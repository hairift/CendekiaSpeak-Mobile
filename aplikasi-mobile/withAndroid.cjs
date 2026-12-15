const { withAndroidManifest,withGradleProperties } = require('expo/config-plugins')
module.exports = config => withGradleProperties(withAndroidManifest(config, c => {
 const manifest=c.modResults.manifest
 const app=manifest.application[0].$
 app['android:usesCleartextTraffic']='false'
 app['android:allowBackup']='false'
 const query={intent:[{action:[{$:{'android:name':'android.intent.action.TTS_SERVICE'}}]}]}
 if(!JSON.stringify(manifest.queries||[]).includes('android.intent.action.TTS_SERVICE')){
  manifest.queries=[...(manifest.queries||[]),query]
 }
 return c
}), c=>{
 const values={'expo.useLegacyPackaging':'true','reactNativeArchitectures':'armeabi-v7a,arm64-v8a,x86_64','android.minSdkVersion':'24'}
 for(const [key,value] of Object.entries(values)){
 c.modResults=c.modResults.filter(x=>x.key!==key)
 c.modResults.push({type:'property',key,value})
 }
 return c
})
