import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Switch } from "react-native";
import { useRouter } from "expo-router";
import { COLORS, RADIUS } from "../lib/theme";
import { clearUser, getSettings, getUser, saveSettings, setOfflineMode } from "../lib/storage";

export default function Settings() {
 const router=useRouter(); const [user,setUser]=useState<any>(null); const [settings,setSettings]=useState({largeText:false,highContrast:false,batterySaver:true,offline:false});
 useEffect(()=>{getUser().then(setUser);getSettings().then(s=>s&&setSettings(v=>({...v,...s})))},[]);
 const update=async(key:string,value:boolean)=>{const next={...settings,[key]:value};setSettings(next);await saveSettings(next);if(key==="offline")await setOfflineMode(value)};
 const logout=async()=>{await clearUser();router.replace("/" as any)};
 return <View style={styles.container}>
  <View style={styles.header}><Pressable onPress={()=>router.back()} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable><View><Text style={styles.title}>Settings</Text><Text style={styles.subtitle}>Accessibility & preferences</Text></View></View>
  <ScrollView contentContainerStyle={styles.content}>
   <View style={styles.profile}><Text style={styles.avatar}>👤</Text><View><Text style={styles.profileName}>{user?.name||"Guest User"}</Text><Text style={styles.profileSub}>{user?.phone||"Emergency access available without login"}</Text></View></View>
   <Text style={styles.section}>Accessibility</Text>
   <Setting title="Large text" subtitle="Make important information easier to read." value={settings.largeText} onChange={v=>update("largeText",v)}/>
   <Setting title="High contrast" subtitle="Increase visual separation between interface elements." value={settings.highContrast} onChange={v=>update("highContrast",v)}/>
   <Text style={styles.section}>Battery & offline</Text>
   <Setting title="Battery saver" subtitle="Reduce unnecessary visual activity." value={settings.batterySaver} onChange={v=>update("batterySaver",v)}/>
   <Setting title="Offline mode" subtitle="Use locally cached prototype information." value={settings.offline} onChange={v=>update("offline",v)}/>
   <Text style={styles.section}>Account</Text>
   <Pressable style={styles.action} onPress={()=>router.push("/auth" as any)}><Text style={styles.actionText}>{user?"Manage account":"Sign in / Register"}</Text><Text style={styles.arrow}>›</Text></Pressable>
   {user&&<Pressable style={styles.logout} onPress={logout}><Text style={styles.logoutText}>Sign out</Text></Pressable>}
  </ScrollView>
 </View>;
}
function Setting({title,subtitle,value,onChange}:{title:string;subtitle:string;value:boolean;onChange:(v:boolean)=>void}) {
 return <View style={styles.setting}><View style={{flex:1}}><Text style={styles.settingTitle}>{title}</Text><Text style={styles.settingSub}>{subtitle}</Text></View><Switch value={value} onValueChange={onChange} />
}
const styles=StyleSheet.create({
 container:{flex:1,backgroundColor:COLORS.paper},header:{backgroundColor:COLORS.navy,paddingTop:55,paddingHorizontal:16,paddingBottom:22,flexDirection:"row",alignItems:"center"},back:{width:42,height:42,borderRadius:21,backgroundColor:COLORS.navy2,alignItems:"center",justifyContent:"center",marginRight:12},backText:{color:COLORS.white,fontSize:34},title:{color:COLORS.white,fontSize:25,fontWeight:"800"},subtitle:{color:"#DCE3FF",fontSize:12},content:{padding:16,paddingBottom:45},profile:{backgroundColor:COLORS.card,borderRadius:RADIUS.lg,padding:17,flexDirection:"row",alignItems:"center",borderWidth:1,borderColor:COLORS.line,marginBottom:20},avatar:{fontSize:34,marginRight:12},profileName:{fontSize:17,fontWeight:"900",color:COLORS.ink},profileSub:{fontSize:11,color:COLORS.muted,marginTop:3},section:{fontSize:18,fontWeight:"900",color:COLORS.ink,marginBottom:10,marginTop:5},setting:{backgroundColor:COLORS.card,borderRadius:RADIUS.lg,padding:16,flexDirection:"row",alignItems:"center",borderWidth:1,borderColor:COLORS.line,marginBottom:10},settingTitle:{fontWeight:"800",color:COLORS.ink},settingSub:{fontSize:11,color:COLORS.muted,lineHeight:17,marginTop:3,paddingRight:10},action:{backgroundColor:COLORS.card,borderRadius:RADIUS.lg,padding:17,flexDirection:"row",justifyContent:"space-between",borderWidth:1,borderColor:COLORS.line},actionText:{fontWeight:"800",color:COLORS.ink},arrow:{fontSize:24,color:COLORS.muted},logout:{marginTop:12,borderRadius:RADIUS.lg,padding:16,alignItems:"center",backgroundColor:"#FFF0F0"},logoutText:{color:COLORS.danger,fontWeight:"900"}
});