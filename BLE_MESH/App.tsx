import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import ResqMesh, {MeshEvent, MeshStatus} from './src/ResqMesh';

const DELHI = {lat: 28.6139, lon: 77.209};

type LogLine = {id: number; at: string; text: string; kind: 'info' | 'sos' | 'error'};

export default function App() {
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState<MeshStatus | null>(null);
  const [queued, setQueued] = useState(0);
  const [gateway, setGateway] = useState('http://10.0.2.2:8000');
  const [log, setLog] = useState<LogLine[]>([]);
  const nextId = useRef(0);

  const append = useCallback((text: string, kind: LogLine['kind'] = 'info') => {
    const line: LogLine = {
      id: nextId.current++,
      at: new Date().toLocaleTimeString(),
      text,
      kind,
    };
    setLog(prev => [line, ...prev].slice(0, 200));
  }, []);

  const refresh = useCallback(async () => {
    try {
      const next = await ResqMesh.getStatus();
      setStatus(next);
      setRunning(next.running);
      // Includes SOS relayed here from other phones, waiting on the gateway.
      setQueued((await ResqMesh.getQueue()).length);
    } catch {
      // Native module not ready yet; the log already carries the reason.
    }
  }, []);

  useEffect(() => {
    let subscription: {remove: () => void} | null = null;
    try {
      subscription = ResqMesh.addListener((event: MeshEvent) => {
        switch (event.type) {
          case 'SOS_RECEIVED':
            append(
              `SOS ${event.messageId} from node ${event.nodeId} - TTL ${event.ttl}, ` +
                `RSSI ${event.rssi} - queued for gateway`,
              'sos',
            );
            break;
          case 'RELAY':
            append(`Relayed at TTL ${event.ttl} to ${event.peers}+${event.subscribers} peer(s)`);
            break;
          case 'CONNECTED':
            append(`Peer connected (RSSI ${event.rssi})`);
            break;
          case 'ADVERTISE_ERROR':
          case 'SCAN_ERROR':
            append(`${event.type}: status ${event.status}`, 'error');
            break;
          default:
            append(event.type);
        }
        refresh();
      });
    } catch (e: any) {
      append(e?.message ?? String(e), 'error');
    }
    return () => subscription?.remove();
  }, [append, refresh]);

  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 3000);
    return () => clearInterval(timer);
  }, [refresh]);

  const guard = (label: string, fn: () => Promise<unknown>) => async () => {
    try {
      await fn();
    } catch (e: any) {
      const message = e?.message ?? String(e);
      append(`${label} failed: ${message}`, 'error');
      Alert.alert(label, message);
    }
  };

  const onStart = guard('Start mesh', async () => {
    await ResqMesh.start();
    setRunning(true);
    append('Mesh started');
    refresh();
  });

  const onStop = guard('Stop mesh', async () => {
    await ResqMesh.stop();
    setRunning(false);
    append('Mesh stopped');
    refresh();
  });

  const onSendSOS = guard('Send SOS', async () => {
    const result = await ResqMesh.sendSOS(DELHI.lat, DELHI.lon, 3);
    append(`Sent SOS ${result.messageId} (${result.packetBytes} bytes)`, 'sos');
    refresh();
  });

  const onSetGateway = guard('Set gateway', async () => {
    await ResqMesh.setGateway(gateway);
    append(`Gateway set to ${gateway}`);
    refresh();
  });

  const onFlush = guard('Flush queue', async () => {
    const {sent, remaining, dropped} = await ResqMesh.flushQueue();
    append(`Queue flushed - sent ${sent}, remaining ${remaining}, dropped ${dropped}`);
  });

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor="#16204d" />

      <View style={styles.header}>
        <Text style={styles.title}>RESQ-MESH</Text>
        <View style={[styles.pill, running ? styles.pillOn : styles.pillOff]}>
          <Text style={styles.pillText}>{running ? 'RUNNING' : 'STOPPED'}</Text>
        </View>
      </View>

      <View style={styles.statusRow}>
        <Stat label="Node" value={status ? shortNode(status.nodeId) : '-'} />
        <Stat label="Out" value={status ? String(status.outboundPeers) : '-'} />
        <Stat label="In" value={status ? String(status.subscribers) : '-'} />
        <Stat label="Seen" value={status ? String(status.seenMessages) : '-'} />
        <Stat label="Queue" value={String(queued)} />
      </View>

      <View style={styles.buttons}>
        <Button label={running ? 'STOP MESH' : 'START MESH'} onPress={running ? onStop : onStart} />
        <Button label="SEND SOS" onPress={onSendSOS} tone="danger" disabled={!running} />
      </View>

      <TextInput
        value={gateway}
        onChangeText={setGateway}
        autoCapitalize="none"
        autoCorrect={false}
        placeholder="http://host:8000"
        placeholderTextColor="#8891ad"
        style={styles.input}
      />

      <View style={styles.buttons}>
        <Button label="SET GATEWAY" onPress={onSetGateway} tone="ghost" />
        <Button label="FLUSH QUEUE" onPress={onFlush} tone="ghost" />
      </View>

      <Text style={styles.logTitle}>Event log</Text>
      <ScrollView style={styles.log} contentContainerStyle={styles.logInner}>
        {log.length === 0 ? (
          <Text style={styles.empty}>Start the mesh to see events.</Text>
        ) : (
          log.map(line => (
            <Text key={line.id} style={[styles.logLine, styles[line.kind]]}>
              {line.at}  {line.text}
            </Text>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function shortNode(id: string) {
  return id.length > 6 ? `…${id.slice(-6)}` : id;
}

function Stat({label, value}: {label: string; value: string}) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Button({
  label,
  onPress,
  tone = 'primary',
  disabled,
}: {
  label: string;
  onPress: () => void;
  tone?: 'primary' | 'danger' | 'ghost';
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({pressed}) => [
        styles.btn,
        tone === 'danger' && styles.btnDanger,
        tone === 'ghost' && styles.btnGhost,
        disabled && styles.btnDisabled,
        pressed && styles.btnPressed,
      ]}>
      <Text style={[styles.btnText, tone === 'ghost' && styles.btnTextGhost]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: '#0f1533', padding: 16},
  header: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between'},
  title: {color: '#ffffff', fontSize: 26, fontWeight: '800', letterSpacing: 1},
  pill: {paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999},
  pillOn: {backgroundColor: '#1e8e5a'},
  pillOff: {backgroundColor: '#4a5273'},
  pillText: {color: '#ffffff', fontSize: 11, fontWeight: '700'},

  statusRow: {flexDirection: 'row', gap: 8, marginTop: 16},
  stat: {flex: 1, backgroundColor: '#1a2450', borderRadius: 12, padding: 10, alignItems: 'center'},
  statValue: {color: '#ffffff', fontSize: 16, fontWeight: '700'},
  statLabel: {color: '#8891ad', fontSize: 11, marginTop: 2},

  buttons: {flexDirection: 'row', gap: 10, marginTop: 12},
  btn: {
    flex: 1,
    backgroundColor: '#2b6cf6',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  btnDanger: {backgroundColor: '#c63b3b'},
  btnGhost: {backgroundColor: 'transparent', borderWidth: 1, borderColor: '#3a4470'},
  btnDisabled: {opacity: 0.4},
  btnPressed: {opacity: 0.75},
  btnText: {color: '#ffffff', fontWeight: '700', fontSize: 14},
  btnTextGhost: {color: '#c6cee8'},

  input: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#3a4470',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#ffffff',
    backgroundColor: '#141c40',
  },

  logTitle: {color: '#8891ad', fontSize: 12, fontWeight: '700', marginTop: 18, marginBottom: 6},
  log: {flex: 1, backgroundColor: '#0a0f26', borderRadius: 12},
  logInner: {padding: 10},
  empty: {color: '#5b6480', fontSize: 12},
  logLine: {fontSize: 11, marginBottom: 4, fontFamily: 'monospace'},
  info: {color: '#8891ad'},
  sos: {color: '#ffb454'},
  error: {color: '#ff7676'},
});
