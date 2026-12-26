/* 저장 코드: 진행 상황을 글자 한 줄로 바꿔 다른 기기·새로 설치한 게임으로 옮긴다(2026-12-11, 원스토어 출시 준비).
   브라우저 저장소는 게임을 지우거나 기기를 바꾸면 사라지므로, 복사해 붙여 넣는 코드로 한다. 세이브 파일(save-room.js)도 이 코드를 담는다.
   휴대폰 설치판 안에서도 파일 내려받기 없이 동작한다. 형식: 'HYB2.' + base64(UTF-8 JSON). 검증은 main.js 의 validateSave 가 한다. */
const SaveCode=(()=>{
  const PREFIX='HYB2.',ABC='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function utf8(str){const out=[];for(let i=0;i<str.length;i++){let c=str.codePointAt(i);if(c>0xffff)i++;
    if(c<0x80)out.push(c);else if(c<0x800)out.push(0xc0|c>>6,0x80|c&63);else if(c<0x10000)out.push(0xe0|c>>12,0x80|c>>6&63,0x80|c&63);
    else out.push(0xf0|c>>18,0x80|c>>12&63,0x80|c>>6&63,0x80|c&63);}return out}
  function fromUtf8(b){let s='';for(let i=0;i<b.length;){const x=b[i++];let c;
    if(x<0x80)c=x;else if(x<0xe0)c=(x&31)<<6|b[i++]&63;else if(x<0xf0){c=(x&15)<<12|(b[i++]&63)<<6|b[i++]&63}else{c=(x&7)<<18|(b[i++]&63)<<12|(b[i++]&63)<<6|b[i++]&63}
    s+=String.fromCodePoint(c)}return s}
  function b64(bytes){let s='';for(let i=0;i<bytes.length;i+=3){const n=bytes[i]<<16|(bytes[i+1]||0)<<8|(bytes[i+2]||0);
    s+=ABC[n>>18&63]+ABC[n>>12&63]+(i+1<bytes.length?ABC[n>>6&63]:'=')+(i+2<bytes.length?ABC[n&63]:'=')}return s}
  function unb64(s){const out=[];let buf=0,bits=0;for(const ch of s){if(ch==='=')break;const v=ABC.indexOf(ch);if(v<0)throw Error('bad');buf=buf<<6|v;bits+=6;if(bits>=8){bits-=8;out.push(buf>>bits&255)}}return out}
  function encode(state){return PREFIX+b64(utf8(JSON.stringify(state)))}
  /* 붙여 넣은 글에서 코드만 골라 객체로 돌려준다. 공백·줄바꿈은 무시한다. 형식이 틀리면 null. */
  function decode(text){
    const s=String(text||'').replace(/\s+/g,''),at=s.indexOf(PREFIX);if(at<0)return null;
    try{const obj=JSON.parse(fromUtf8(unb64(s.slice(at+PREFIX.length))));return obj&&typeof obj==='object'?obj:null}catch{return null}
  }
  return {PREFIX,encode,decode};
})();
