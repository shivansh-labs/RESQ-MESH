/**
 * The offline queue is what keeps an SOS alive between "no internet" and
 * "internet came back", so its retry and give-up behaviour is worth pinning down.
 *
 * It also carries the point of the whole mesh: an SOS relayed here from another
 * phone must be queued for the gateway too, otherwise only the originating phone
 * could ever report and hopping would buy nothing.
 */

const mockUpload = jest.fn();
const mockCreate = jest.fn();
const mockBroadcast = jest.fn().mockResolvedValue(true);
const mockListeners: Array<(event: any) => void> = [];

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('react-native', () => ({
  Platform: {OS: 'android'},
  NativeModules: {
    ResqMeshModule: {
      createSOSPacket: (...args: unknown[]) => mockCreate(...args),
      broadcastPacket: (...args: unknown[]) => mockBroadcast(...args),
      uploadToGateway: (...args: unknown[]) => mockUpload(...args),
      getMissingPermissions: () => Promise.resolve([]),
      start: () => Promise.resolve(true),
      stop: () => Promise.resolve(true),
      setGateway: () => Promise.resolve(true),
    },
  },
  NativeEventEmitter: class {
    addListener(_name: string, cb: (event: any) => void) {
      mockListeners.push(cb);
      return {
        remove() {
          const i = mockListeners.indexOf(cb);
          if (i >= 0) {
            mockListeners.splice(i, 1);
          }
        },
      };
    }
  },
  PermissionsAndroid: {
    RESULTS: {GRANTED: 'granted'},
    requestMultiple: () => Promise.resolve({}),
  },
}));

import ResqMesh from '../src/ResqMesh';

const PACKET = 'Uk0BAQ=='; // stand-in; the queue never inspects the bytes

/** Fires an event the way the native engine would. */
function emitMesh(event: Record<string, unknown>) {
  mockListeners.forEach(listener => listener(event));
}

/** An SOS arriving from another phone, already TTL-decremented by a relay. */
function relayedSOS(messageId: string, packetBase64 = PACKET) {
  return {
    type: 'SOS_RECEIVED',
    messageId,
    nodeId: '99',
    lat: 28.6139,
    lon: 77.209,
    ttl: 6,
    priority: 3,
    rssi: -70,
    packetBase64,
  };
}

/** Lets the un-awaited enqueue inside the event listener settle. */
const settle = () => new Promise<void>(resolve => setImmediate(() => resolve()));

beforeEach(async () => {
  jest.clearAllMocks();
  await ResqMesh.stop(); // drops any listener a previous test attached
  await ResqMesh.clearQueue();
  mockCreate.mockResolvedValue({
    messageId: 'msg-1',
    packetBase64: PACKET,
    packetBytes: 24,
  });
});

describe('offline queue', () => {
  it('queues an SOS and still broadcasts it to the mesh', async () => {
    await ResqMesh.sendSOS(28.6139, 77.209, 3);

    expect(mockBroadcast).toHaveBeenCalledWith(PACKET);
    const queue = await ResqMesh.getQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0]).toMatchObject({messageId: 'msg-1', attempts: 0});
  });

  it('does not queue the same message twice', async () => {
    await ResqMesh.sendSOS(28.6139, 77.209, 3);
    await ResqMesh.sendSOS(28.6139, 77.209, 3);

    expect(await ResqMesh.getQueue()).toHaveLength(1);
  });

  it('clears the queue once the gateway accepts', async () => {
    await ResqMesh.sendSOS(28.6139, 77.209, 3);
    mockUpload.mockResolvedValue({accepted: true});

    const result = await ResqMesh.flushQueue();

    expect(result).toEqual({sent: 1, remaining: 0, dropped: 0});
    expect(await ResqMesh.getQueue()).toHaveLength(0);
  });

  it('keeps the SOS and counts the attempt when upload fails', async () => {
    await ResqMesh.sendSOS(28.6139, 77.209, 3);
    mockUpload.mockRejectedValue(new Error('network down'));

    const result = await ResqMesh.flushQueue();

    expect(result).toEqual({sent: 0, remaining: 1, dropped: 0});
    expect((await ResqMesh.getQueue())[0].attempts).toBe(1);
  });

  it('treats a rejection from the gateway as a failure', async () => {
    await ResqMesh.sendSOS(28.6139, 77.209, 3);
    mockUpload.mockResolvedValue({accepted: false});

    const result = await ResqMesh.flushQueue();

    expect(result.remaining).toBe(1);
    expect(result.sent).toBe(0);
  });

  it('gives up after 10 attempts instead of retrying forever', async () => {
    await ResqMesh.sendSOS(28.6139, 77.209, 3);
    mockUpload.mockRejectedValue(new Error('network down'));

    for (let i = 1; i < 10; i++) {
      const result = await ResqMesh.flushQueue();
      expect(result.remaining).toBe(1);
      expect((await ResqMesh.getQueue())[0].attempts).toBe(i);
    }

    const final = await ResqMesh.flushQueue();
    expect(final).toEqual({sent: 0, remaining: 0, dropped: 1});
    expect(await ResqMesh.getQueue()).toHaveLength(0);
  });

  it('survives corrupt storage rather than blocking the SOS path', async () => {
    const AsyncStorage = require('@react-native-async-storage/async-storage');
    await AsyncStorage.setItem('@resq_mesh/offline_queue', 'not json');

    expect(await ResqMesh.getQueue()).toEqual([]);
  });
});

describe('relayed SOS reach the gateway', () => {
  it('queues an SOS that hopped here from another phone', async () => {
    await ResqMesh.start();

    emitMesh(relayedSOS('relayed-1'));
    await settle();

    const queue = await ResqMesh.getQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0]).toMatchObject({
      messageId: 'relayed-1',
      packetBase64: PACKET,
      attempts: 0,
    });
  });

  it('uploads a relayed SOS on behalf of the original sender', async () => {
    await ResqMesh.start();
    emitMesh(relayedSOS('relayed-2'));
    await settle();

    mockUpload.mockResolvedValue({accepted: true});
    const result = await ResqMesh.flushQueue();

    expect(mockUpload).toHaveBeenCalledWith('relayed-2', PACKET);
    expect(result).toEqual({sent: 1, remaining: 0, dropped: 0});
  });

  it('queues the same relayed SOS once even when several neighbours deliver it', async () => {
    await ResqMesh.start();

    emitMesh(relayedSOS('relayed-3'));
    emitMesh(relayedSOS('relayed-3'));
    emitMesh(relayedSOS('relayed-3'));
    await settle();

    expect(await ResqMesh.getQueue()).toHaveLength(1);
  });

  it('keeps queueing distinct relayed messages', async () => {
    await ResqMesh.start();

    emitMesh(relayedSOS('a'));
    await settle();
    emitMesh(relayedSOS('b'));
    await settle();

    const ids = (await ResqMesh.getQueue()).map(i => i.messageId);
    expect(ids).toEqual(['a', 'b']);
  });

  it('ignores mesh events that are not an SOS', async () => {
    await ResqMesh.start();

    emitMesh({type: 'CONNECTED', rssi: -60});
    emitMesh({type: 'RELAY', ttl: 5});
    emitMesh({type: 'SOS_RECEIVED', messageId: 'no-packet'}); // malformed
    await settle();

    expect(await ResqMesh.getQueue()).toHaveLength(0);
  });

  it('stops queueing once the mesh is stopped', async () => {
    await ResqMesh.start();
    await ResqMesh.stop();

    emitMesh(relayedSOS('after-stop'));
    await settle();

    expect(await ResqMesh.getQueue()).toHaveLength(0);
  });

  it('does not attach a second listener when started twice', async () => {
    await ResqMesh.start();
    await ResqMesh.start();

    expect(mockListeners).toHaveLength(1);
  });

  it('bounds the queue so an offline phone cannot fill its storage', async () => {
    await ResqMesh.start();

    for (let i = 0; i < 520; i++) {
      emitMesh(relayedSOS(`bulk-${i}`));
      await settle();
    }

    const queue = await ResqMesh.getQueue();
    expect(queue).toHaveLength(500);
    // Oldest dropped first, so the most recent survive.
    expect(queue[queue.length - 1].messageId).toBe('bulk-519');
    expect(queue[0].messageId).toBe('bulk-20');
  });
});
