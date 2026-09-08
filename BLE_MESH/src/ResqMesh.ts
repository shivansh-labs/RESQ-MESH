import {
  EmitterSubscription,
  NativeEventEmitter,
  NativeModules,
  PermissionsAndroid,
  Permission,
  Platform,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const {ResqMeshModule} = NativeModules;

const QUEUE_KEY = '@resq_mesh/offline_queue';

/** Give up on a queued SOS after this many failed gateway uploads. */
const MAX_ATTEMPTS = 10;

/**
 * Cap on queued SOS packets. A phone in a busy mesh relays everything it hears,
 * so without a bound the queue could grow indefinitely while offline. The oldest
 * are dropped first.
 */
const MAX_QUEUE = 500;

export type MeshEvent = {
  type:
    | 'STARTED'
    | 'STOPPED'
    | 'ADVERTISING'
    | 'ADVERTISE_ERROR'
    | 'SCAN_ERROR'
    | 'GATT_SERVER_READY'
    | 'CONNECTED'
    | 'PEER_DISCONNECTED'
    | 'SUBSCRIBER_CHANGED'
    | 'MTU'
    | 'SOS_RECEIVED'
    | 'RELAY';
  [key: string]: unknown;
};

export type MeshStatus = {
  running: boolean;
  nodeId: string;
  outboundPeers: number;
  subscribers: number;
  seenMessages: number;
  gateway: string;
};

export type QueueItem = {
  messageId: string;
  packetBase64: string;
  createdAt: number;
  attempts: number;
};

const isAndroid = Platform.OS === 'android';

function assertAvailable() {
  if (!isAndroid) {
    throw new Error('RESQ-MESH needs Android; BLE peripheral mode is not implemented on iOS here.');
  }
  if (!ResqMeshModule) {
    throw new Error(
      'ResqMeshModule is not linked. Rebuild the app with "npm run android" - a Metro reload is not enough for native changes.',
    );
  }
}

class ResqMesh {
  private emitter = isAndroid && ResqMeshModule ? new NativeEventEmitter(ResqMeshModule) : null;

  /** Internal subscription that queues relayed SOS for the gateway. */
  private relaySub: EmitterSubscription | null = null;

  /**
   * Android 12+ refuses every BLE call until these are granted at runtime.
   * The old code only *checked* them and threw, so start() could never succeed
   * on a modern phone.
   */
  async ensurePermissions(): Promise<boolean> {
    assertAvailable();
    const missing: string[] = await ResqMeshModule.getMissingPermissions();
    if (missing.length === 0) {
      return true;
    }
    const granted = await PermissionsAndroid.requestMultiple(missing as Permission[]);
    return missing.every(p => granted[p as Permission] === PermissionsAndroid.RESULTS.GRANTED);
  }

  /** Requests permissions, then starts advertising, scanning and the GATT server. */
  async start(): Promise<boolean> {
    assertAvailable();
    if (!(await this.ensurePermissions())) {
      throw new Error('Bluetooth permissions were denied, so the mesh cannot start.');
    }
    this.watchForRelayedSOS();
    return ResqMeshModule.start();
  }

  stop(): Promise<boolean> {
    assertAvailable();
    this.relaySub?.remove();
    this.relaySub = null;
    return ResqMeshModule.stop();
  }

  /**
   * The point of the mesh: an SOS that hopped here from someone else is queued for
   * the gateway too, so whichever phone regains internet first uploads it on the
   * sender's behalf. Without this, only the originating phone could ever report.
   *
   * The engine has already de-duplicated by message id before emitting, and
   * [enqueue] refuses repeats, so relayed copies arriving from several neighbours
   * are queued once.
   */
  private watchForRelayedSOS() {
    if (this.relaySub || !this.emitter) {
      return;
    }
    this.relaySub = this.emitter.addListener('meshEvent', (event: MeshEvent) => {
      if (event.type !== 'SOS_RECEIVED') {
        return;
      }
      const {messageId, packetBase64} = event;
      if (typeof messageId !== 'string' || typeof packetBase64 !== 'string') {
        return;
      }
      // Deliberately not awaited: a storage failure must not stall the mesh.
      this.enqueue(messageId, packetBase64).catch(() => {});
    });
  }

  getStatus(): Promise<MeshStatus> {
    assertAvailable();
    return ResqMeshModule.getStatus();
  }

  /** Builds a 24-byte SOS, queues it for the gateway, and floods it into the mesh. */
  async sendSOS(lat: number, lon: number, priority = 3) {
    assertAvailable();
    const result = await ResqMeshModule.createSOSPacket(lat, lon, priority);
    await this.enqueue(result.messageId, result.packetBase64);
    await ResqMeshModule.broadcastPacket(result.packetBase64);
    return result as {messageId: string; packetBase64: string; packetBytes: number};
  }

  setGateway(url: string): Promise<boolean> {
    assertAvailable();
    return ResqMeshModule.setGateway(url);
  }

  // ------------------------------------------------------------ offline queue

  private async readQueue(): Promise<QueueItem[]> {
    try {
      const raw = await AsyncStorage.getItem(QUEUE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      // Corrupt storage must not brick the SOS path.
      return [];
    }
  }

  private async enqueue(messageId: string, packetBase64: string) {
    const queue = await this.readQueue();
    if (queue.some(item => item.messageId === messageId)) {
      return;
    }
    queue.push({messageId, packetBase64, createdAt: Date.now(), attempts: 0});
    // Drop the oldest rather than let an offline phone fill its storage.
    const bounded = queue.slice(-MAX_QUEUE);
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(bounded));
  }

  async getQueue(): Promise<QueueItem[]> {
    return this.readQueue();
  }

  /** Tries every queued SOS against the gateway. Survivors keep their attempt count. */
  async flushQueue(): Promise<{sent: number; remaining: number; dropped: number}> {
    assertAvailable();
    const queue = await this.readQueue();
    const remaining: QueueItem[] = [];
    let sent = 0;
    let dropped = 0;

    for (const item of queue) {
      try {
        const result = await ResqMeshModule.uploadToGateway(item.messageId, item.packetBase64);
        if (!result?.accepted) {
          throw new Error('Gateway rejected the packet');
        }
        sent++;
      } catch {
        const attempts = item.attempts + 1;
        if (attempts >= MAX_ATTEMPTS) {
          dropped++;
        } else {
          remaining.push({...item, attempts});
        }
      }
    }

    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
    return {sent, remaining: remaining.length, dropped};
  }

  async clearQueue() {
    await AsyncStorage.removeItem(QUEUE_KEY);
  }

  // ----------------------------------------------------------------- events

  addListener(callback: (event: MeshEvent) => void): EmitterSubscription {
    if (!this.emitter) {
      throw new Error('Mesh events are only available on Android.');
    }
    return this.emitter.addListener('meshEvent', callback);
  }

  /** Kept for the older call site: ResqMesh.events.addListener(cb). */
  events = {
    addListener: (callback: (event: MeshEvent) => void) => this.addListener(callback),
  };
}

export default new ResqMesh();
