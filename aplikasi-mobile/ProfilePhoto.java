package id.ac.ucic.cendekiaspeak;

import android.graphics.*;
import android.app.Activity;
import android.content.Intent;
import android.media.ExifInterface;
import android.net.Uri;
import android.util.Base64;
import com.facebook.react.bridge.*;
import java.io.*;

public final class ProfilePhoto extends ReactContextBaseJavaModule {
  private static final int PICK=4752;
  private Promise pending;
  ProfilePhoto(ReactApplicationContext c){
    super(c);
    c.addActivityEventListener(new BaseActivityEventListener(){
      @Override public void onActivityResult(Activity activity,int code,int result,Intent data){
        if(code!=PICK||pending==null)return;
        Promise promise=pending;
        pending=null;
        if(result!=Activity.RESULT_OK||data==null||data.getData()==null){promise.resolve(null);return;}
        resize(data.getData(),promise);
      }
    });
  }
  @ReactMethod public void choose(Promise promise){
    UiThreadUtil.runOnUiThread(()->{
      Activity activity=getCurrentActivity();
      if(activity==null||pending!=null){promise.reject("BUSY","Coba lagi setelah kembali ke aplikasi.");return;}
      pending=promise;
      Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
          .setType("image/*").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

      try{activity.startActivityForResult(intent,PICK);}
      catch(Exception e){
        try{activity.startActivityForResult(intent.setAction(Intent.ACTION_GET_CONTENT),PICK);}
        catch(Exception ignored){pending=null;promise.reject("PICK","Pemilih foto tidak tersedia.");}
      }
    });
  }
  @Override public String getName(){return "ProfilePhoto";}
  private InputStream read(Uri uri)throws IOException{
    return getReactApplicationContext().getContentResolver().openInputStream(uri);
  }
  private void resize(Uri uri,Promise promise){
    new Thread(()->{
      try{

        BitmapFactory.Options opts=new BitmapFactory.Options();
        opts.inJustDecodeBounds=true;
        try(InputStream in=read(uri)){BitmapFactory.decodeStream(in,null,opts);}
        if(opts.outWidth<=0||opts.outHeight<=0)throw new IOException();
        opts.inJustDecodeBounds=false;
        opts.inSampleSize=1;
        while(Math.max(opts.outWidth,opts.outHeight)/opts.inSampleSize>1280)opts.inSampleSize*=2;
        Bitmap image;
        try(InputStream in=read(uri)){image=BitmapFactory.decodeStream(in,null,opts);}
        if(image==null)throw new IOException();
        int o=1;
        try(InputStream in=read(uri)){o=new ExifInterface(in).getAttributeInt(ExifInterface.TAG_ORIENTATION,1);}catch(IOException ignored){}
        int w=image.getWidth(),h=image.getHeight(),side=Math.min(w,h);
        Bitmap square=Bitmap.createBitmap(420,420,Bitmap.Config.ARGB_8888);
        Canvas canvas=new Canvas(square);
        canvas.drawColor(Color.WHITE);
        if(o==2||o==4||o==5||o==7)canvas.scale(-1,1,210,210);
        canvas.rotate(o==6||o==5?90:o==8||o==7?-90:o==3||o==4?180:0,210,210);
        canvas.drawBitmap(image,new Rect((w-side)/2,(h-side)/2,(w-side)/2+side,(h-side)/2+side),new Rect(0,0,420,420),new Paint(Paint.FILTER_BITMAP_FLAG));
        image.recycle();
        ByteArrayOutputStream out=new ByteArrayOutputStream();
        if(!square.compress(Bitmap.CompressFormat.JPEG,85,out))throw new IOException();
        square.recycle();
        promise.resolve("data:image/jpeg;base64,"+Base64.encodeToString(out.toByteArray(),Base64.NO_WRAP));
      }catch(Exception | OutOfMemoryError e){promise.reject("PHOTO","Foto tidak terbaca. Coba foto JPG atau PNG lain.");}
    }).start();
  }
}
