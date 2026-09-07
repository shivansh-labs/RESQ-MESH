import {NativeEventEmitter, NativeModules, Platform} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const {ResqMeshModule} = NativeModules;
const KEY='@resq_mesh/offline_queue';

class ResqMesh {
  private emitter=Platform.OS==='android'?new NativeEventEmitter(ResqMeshModule):null;
  start(){return ResqMeshModule.start();}
  stop(){return ResqMeshModule.stop();}

  async sendSOS(lat:number,lon:number,priority=3){
    const r=await ResqMeshModule.createSOSPacket(lat,lon,priority);
    await this.enqueue(r.messageId,r.packetBase64);
    await ResqMeshModule.broadcastPacket(r.packetBase64);
    return r;
  }

  private async enqueue(messageId:string,packetBase64:string){
    const raw=await AsyncStorage.getItem(KEY);
    const q=raw?JSON.parse(raw):[];
    if(!q.some((x:any)=>x.messageId===messageId)){
      q.push({messageId,packetBase64,createdAt:Date.now(),attempts:0});
      await AsyncStorage.setItem(KEY,JSON.stringify(q));
    }
  }

  async flushQueue(){
    const raw=await AsyncStorage.getItem(KEY);
    const q=raw?JSON.parse(raw):[];
    const remaining:any[]=[];
    for(const item of q){
      try{
        const r=await ResqMeshModule.uploadToGateway(item.messageId,item.packetBase64);
        if(!r?.accepted)throw new Error('Gateway rejected');
      }catch{remaining.push({...item,attempts:item.attempts+1});}
    }
    await AsyncStorage.setItem(KEY,JSON.stringify(remaining));
    return {remaining:remaining.length};
  }

  setGateway(url:string){return ResqMeshModule.setGateway(url);}
  events={addListener:(cb:(e:any)=>void)=>this.emitter!.addListener('meshEvent',cb)};
}
export default new ResqMesh();
