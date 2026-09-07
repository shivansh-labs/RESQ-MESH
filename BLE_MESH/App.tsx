import React,{useEffect,useState} from 'react';
import {Button,SafeAreaView,Text,TextInput,View} from 'react-native';
import ResqMesh from './src/ResqMesh';

const ActionButton = Button as unknown as ((props: {
  title: string;
  onPress: () => void | Promise<void>;
}) => any);

export default function App(){
 const [status,setStatus]=useState('Stopped');
 const [gateway,setGateway]=useState('http://localhost:8081');
 useEffect(()=>{const s=ResqMesh.events.addListener(e=>setStatus(JSON.stringify(e)));return()=>s.remove()},[]);
 return <SafeAreaView style={{flex:1,padding:24}}>
  <Text style={{fontSize:28,fontWeight:'700'}}>RESQ-MESH</Text>
  <Text style={{marginVertical:16}}>{status}</Text>
    <ActionButton title="START MESH" onPress={async()=>{await ResqMesh.start();setStatus('Mesh running')}}/>
  <View style={{height:16}}/>
    <ActionButton title="SEND SOS" onPress={async()=>{const r=await ResqMesh.sendSOS(28.6139,77.2090,3);setStatus(`SOS ${r.messageId} queued`)}}/>
  <TextInput value={gateway} onChangeText={setGateway} style={{borderWidth:1,padding:10,marginTop:24}}/>
    <ActionButton title="SET GATEWAY" onPress={async()=>{await ResqMesh.setGateway(gateway);setStatus('Gateway set')}}/>
    <ActionButton title="FLUSH OFFLINE QUEUE" onPress={async()=>{const r=await ResqMesh.flushQueue();setStatus(`Queue remaining: ${r.remaining}`)}}/>
 </SafeAreaView>
}
