const fs=require('node:fs')
for (const name of ['expo-av','expo-modules-core']) {
 const path='node_modules/'+name+'/android/CMakeLists.txt'
 const contents=fs.readFileSync(path,'utf8')
 if(!contents.includes('set(CMAKE_SUPPRESS_REGENERATION ON)')){
 fs.writeFileSync(path,'set(CMAKE_SUPPRESS_REGENERATION ON)\n'+contents)
 }
}
