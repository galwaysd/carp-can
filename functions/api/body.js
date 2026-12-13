// Bound bytes before decoding or parsing. Chunked requests have the same limit.
export async function boundedJSON(request,max){
 const length=request.headers.get('Content-Length');
 if(length!==null&&(!/^\d+$/.test(length)||Number(length)>max))return {status:413};
 if(!request.body)return {status:400};
 const reader=request.body.getReader();const chunks=[];let size=0;
 try{
  while(true){
   const {value,done}=await reader.read();if(done)break;
   size+=value.byteLength;
   if(size>max){await reader.cancel().catch(()=>{});return {status:413}}
   chunks.push(value);
  }
  const bytes=new Uint8Array(size);let off=0;
  for(const chunk of chunks){bytes.set(chunk,off);off+=chunk.byteLength}
  return {value:JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))};
 }catch{return {status:400}}finally{reader.releaseLock()}
}
