const MAX_PHOTO_EDGE=1600;
const JPEG_QUALITY=0.76;
export function fitPhotoDimensions(width,height,maxEdge=MAX_PHOTO_EDGE){width=Number(width);height=Number(height);if(!(width>0&&height>0))throw new Error("Invalid photo dimensions.");const scale=Math.min(1,maxEdge/Math.max(width,height));return{width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};}
function jpegName(name){const clean=String(name||"photo").replace(/\.[^.]+$/,"");return `${clean||"photo"}.jpg`;}
function canvasBlob(canvas,type,quality){return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Photo compression failed.")),type,quality));}
export async function compressPhotoForTransport(file,{maxEdge=MAX_PHOTO_EDGE,quality=JPEG_QUALITY}={}){if(!file||!String(file.type||"").startsWith("image/"))return{blob:file,name:file?.name||"attachment",type:file?.type||"application/octet-stream",size:file?.size||0,compressed:false};let bitmap;try{try{bitmap=await createImageBitmap(file,{imageOrientation:"from-image"});}catch{bitmap=await createImageBitmap(file);}const dimensions=fitPhotoDimensions(bitmap.width,bitmap.height,maxEdge),canvas=document.createElement("canvas");canvas.width=dimensions.width;canvas.height=dimensions.height;const context=canvas.getContext("2d",{alpha:false});if(!context)throw new Error("Photo compression is unavailable.");context.drawImage(bitmap,0,0,dimensions.width,dimensions.height);const compressed=await canvasBlob(canvas,"image/jpeg",quality);if(compressed.size>=file.size)return{blob:file,name:file.name||"photo",type:file.type,size:file.size,compressed:false};return{blob:compressed,name:jpegName(file.name),type:"image/jpeg",size:compressed.size,compressed:true};}catch{return{blob:file,name:file.name||"photo",type:file.type||"application/octet-stream",size:file.size,compressed:false};}finally{bitmap?.close?.();}}
export const PHOTO_COMPRESSION_POLICY=Object.freeze({maxEdge:MAX_PHOTO_EDGE,jpegQuality:JPEG_QUALITY});
/* Profile picture (owner, 4 Dec): any photo from the gallery, Files or the camera is fitted automatically to the
 * round picture slot — centred, cropped to a square, shrunk to PROFILE_PICTURE_EDGE — and kept as a small JPEG
 * data address stored with the profile (no web link to type). */
export const PROFILE_PICTURE_EDGE=192;
export const PROFILE_PICTURE_MAX_CHARS=60000;
export function squareCropBox(width,height){width=Number(width);height=Number(height);if(!(width>0&&height>0))throw new Error("Invalid photo dimensions.");const side=Math.min(width,height);return{x:Math.round((width-side)/2),y:Math.round((height-side)/2),side};}
/* Older phones' web views may not decode a photo with createImageBitmap: use a picture element instead. */
function imageElementFrom(file){return new Promise((resolve,reject)=>{const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{const w=img.naturalWidth,h=img.naturalHeight;resolve({width:w,height:h,_img:img,close(){URL.revokeObjectURL(url);}});};img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("This picture could not be read. Choose another one."));};img.src=url;});}
export async function fitProfilePicture(file,{edge=PROFILE_PICTURE_EDGE,quality=0.82}={}){
  if(!file||!String(file.type||"").startsWith("image/")&&!/\.(jpe?g|png|heic|heif|gif|webp)$/i.test(String(file.name||"")))throw new Error("Choose a picture.");
  let bitmap;
  try{
    try{bitmap=await createImageBitmap(file,{imageOrientation:"from-image"});}catch{try{bitmap=await createImageBitmap(file);}catch{bitmap=await imageElementFrom(file);}}
    const box=squareCropBox(bitmap.width,bitmap.height),canvas=document.createElement("canvas");
    canvas.width=edge;canvas.height=edge;
    const ctx=canvas.getContext("2d");if(!ctx)throw new Error("This picture could not be read.");
    ctx.fillStyle="#ffffff";ctx.fillRect(0,0,edge,edge);
    ctx.drawImage(bitmap._img||bitmap,box.x,box.y,box.side,box.side,0,0,edge,edge);
    let q=quality,url=canvas.toDataURL("image/jpeg",q);
    while(url.length>PROFILE_PICTURE_MAX_CHARS&&q>0.4){q-=0.1;url=canvas.toDataURL("image/jpeg",q);}
    if(!/^data:image\/jpeg;base64,/.test(url)||url.length>PROFILE_PICTURE_MAX_CHARS)throw new Error("This picture could not be made small enough.");
    return url;
  }catch(err){if(err?.message&&/picture/i.test(err.message))throw err;throw new Error("This picture could not be read. Choose another one.");}
  finally{try{bitmap?.close?.();}catch{}}
}
