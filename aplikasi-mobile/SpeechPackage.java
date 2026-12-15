package id.ac.ucic.cendekiaspeak;

import android.content.Intent;
import android.os.Bundle;
import android.speech.*;
import com.facebook.react.ReactPackage;
import com.facebook.react.bridge.*;
import com.facebook.react.modules.core.DeviceEventManagerModule;
import com.facebook.react.uimanager.ViewManager;
import java.util.*;

public final class SpeechPackage implements ReactPackage {
  public List<NativeModule> createNativeModules(ReactApplicationContext c) {
    return Arrays.asList(new Coach(c),new ProfilePhoto(c));
  }
  public List<ViewManager> createViewManagers(ReactApplicationContext c) {
    return Collections.emptyList();
  }
  public static final class Coach extends ReactContextBaseJavaModule implements LifecycleEventListener {
    SpeechRecognizer recognizer;
    final OfflineSpeech local=new OfflineSpeech();
    @ReactMethod public void listenLocal(){
      UiThreadUtil.runOnUiThread(()->{close();local.start(getReactApplicationContext(),this::emit);});
    }
    Coach(ReactApplicationContext c) {super(c); c.addLifecycleEventListener(this);}
    @Override public String getName() {return "SpeechCoach";}
    void emit(String kind,String text){
      WritableMap data=Arguments.createMap();
      data.putString("kind",kind);
      data.putString("text",text);
      getReactApplicationContext().getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class).emit("speechCoach",data);
    }
    void close(){
      local.cancel();
      SpeechRecognizer old=recognizer;
      recognizer=null;
      if(old!=null){old.cancel();old.destroy();}
    }
    @ReactMethod public void cancel(){UiThreadUtil.runOnUiThread(this::close);}
    @ReactMethod public void finish(){UiThreadUtil.runOnUiThread(()->{local.finish();if(recognizer!=null)recognizer.stopListening();});}
    @ReactMethod public void listen(){
      UiThreadUtil.runOnUiThread(()->{
        close();
        ReactApplicationContext ctx=getReactApplicationContext();
        try{
          if(!SpeechRecognizer.isRecognitionAvailable(ctx)){emit("error","Layanan pengenal suara belum tersedia di HP ini.");return;}
          final SpeechRecognizer current=SpeechRecognizer.createSpeechRecognizer(ctx);
          recognizer=current;
          current.setRecognitionListener(new RecognitionListener(){
            public void onReadyForSpeech(Bundle b){if(current==recognizer)emit("ready","");}
            public void onBeginningOfSpeech(){}
            public void onRmsChanged(float r){}
            public void onBufferReceived(byte[] a){}
            public void onEndOfSpeech(){}
            public void onEvent(int n,Bundle b){}
            public void onError(int n){
              if(recognizer!=current)return;
              close();
              emit("error",n==9?"Izinkan mikrofon untuk melanjutkan.":n==1||n==2?"Periksa internet atau unduh paket suara Inggris.":"Ucapan belum terbaca. Coba lagi di tempat tenang.");
            }
            void result(Bundle b,boolean last){
              if(recognizer!=current)return;
              ArrayList<String> lines=b==null?null:b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
              String text=lines==null||lines.isEmpty()?"":lines.get(0);
              if(last)close();
              if(!text.isEmpty())emit(last?"final":"partial",text);
              else if(last)emit("error","Coba ucapkan kalimat sekali lagi.");
            }
            public void onResults(Bundle b){result(b,true);}
            public void onPartialResults(Bundle b){result(b,false);}
          });
          Intent i=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
          i.putExtra(RecognizerIntent.EXTRA_LANGUAGE,"en-US");
          i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
          i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS,true);
          current.startListening(i);
        }catch(Exception e){close();emit("error","Pengenal suara tidak tersedia. Gunakan latihan rekam.");}
      });
    }
    public void onHostResume(){}
    public void onHostPause(){if(recognizer!=null){close();emit("error","Latihan dijeda. Coba lagi.");}}
    public void onHostDestroy(){close();}
  }
}
