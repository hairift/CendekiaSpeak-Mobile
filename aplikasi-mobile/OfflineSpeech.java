package id.ac.ucic.cendekiaspeak;

import android.content.Context;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import android.os.Handler;
import android.os.Looper;
import java.io.*;
import java.util.concurrent.*;
import java.util.zip.*;
import org.json.JSONObject;
import org.vosk.Model;
import org.vosk.Recognizer;

// One worker owns the model, recognizer and microphone, including cleanup.
final class OfflineSpeech {
  interface Output { void send(String kind,String text); }
  private final ExecutorService worker=Executors.newSingleThreadExecutor();
  private final Handler main=new Handler(Looper.getMainLooper());
  private volatile int generation;
  private volatile boolean finish;
  private Model model;
  private final Runnable release=()->worker.execute(()->{
    if(model!=null){model.close();model=null;}
  });
  void cancel(){generation++;}
  void finish(){finish=true;}
  void start(Context context,Output output){
    main.removeCallbacks(release);
    int id=++generation;
    finish=false;
    worker.execute(()->{
      Output emit=(kind,text)->main.post(()->{if(generation==id)output.send(kind,text);});
      try{
        if(model==null)model=new Model(extract(context));
        if(id!=generation)return;
        try(Recognizer recognizer=new Recognizer(model,16000f)){
          int min=AudioRecord.getMinBufferSize(16000,AudioFormat.CHANNEL_IN_MONO,AudioFormat.ENCODING_PCM_16BIT);
          AudioRecord mic=new AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION,16000,
            AudioFormat.CHANNEL_IN_MONO,AudioFormat.ENCODING_PCM_16BIT,Math.max(32000,min*2));
          try{
            if(id!=generation)return;
            mic.startRecording();
            if(mic.getRecordingState()!=AudioRecord.RECORDSTATE_RECORDING)throw new IOException();
            emit.send("ready","");
            short[] samples=new short[1600];
            String previous="",result="";
            int count=0;
            while(generation==id&&!finish&&count<16000*20){
              int n=mic.read(samples,0,samples.length);
              if(n<=0)throw new IOException();
              count+=n;
              if(recognizer.acceptWaveForm(samples,n)){
                result=new JSONObject(recognizer.getResult()).optString("text").trim();
                if(!result.isEmpty())break;
              }else{
                String part=new JSONObject(recognizer.getPartialResult()).optString("partial").trim();
                if(!part.isEmpty()&&!part.equals(previous)){previous=part;emit.send("partial",part);}
              }
            }
            if(generation!=id)return;
            if(result.isEmpty())result=new JSONObject(recognizer.getFinalResult()).optString("text").trim();
            if(result.isEmpty())emit.send("error","Suara belum terbaca. Dekatkan mikrofon lalu ulangi.");
            else emit.send("final",result);
          }finally{mic.release();}
        }
      }catch(Exception | LinkageError | OutOfMemoryError e){
        emit.send("error","Pemeriksa lokal belum bisa digunakan. Tutup aplikasi lain yang memakai mikrofon atau coba pengenal suara HP.");
      }finally{main.post(()->{if(generation==id||generation==id+1)main.postDelayed(release,60000);});}
    });
  }

  private static synchronized String extract(Context c)throws IOException{
    File dir=new File(c.getNoBackupFilesDir(),"english-015");
    File ok=new File(dir,"complete");
    if(!ok.isFile()){
      try(ZipInputStream in=new ZipInputStream(new BufferedInputStream(c.getAssets().open("english.zip")))){
        ZipEntry entry;
        byte[] buffer=new byte[65536];
        while((entry=in.getNextEntry())!=null){
          if(entry.isDirectory())continue;
          File f=new File(dir,entry.getName());
          if(!f.getCanonicalPath().startsWith(dir.getCanonicalPath()+File.separator))throw new IOException();
          f.getParentFile().mkdirs();
          try(FileOutputStream out=new FileOutputStream(f)){
            int n;
            while((n=in.read(buffer))!=-1)out.write(buffer,0,n);
          }
        }
      }
      ok.createNewFile();
    }
    return new File(dir,"vosk-model-small-en-us-0.15").getAbsolutePath();
  }
}
