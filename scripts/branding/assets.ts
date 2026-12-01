import { optimize } from 'svgo';
import sharp from 'sharp';

const tags=new Set('svg g defs path rect circle ellipse line polygon polyline title desc text tspan textPath clipPath mask pattern linearGradient radialGradient stop filter feBlend feColorMatrix feComponentTransfer feComposite feConvolveMatrix feDiffuseLighting feDisplacementMap feDistantLight feDropShadow feFlood feFuncA feFuncB feFuncG feFuncR feGaussianBlur feImage feMerge feMergeNode feMorphology feOffset fePointLight feSpecularLighting feSpotLight feTile feTurbulence use symbol image'.split(' '));
const fragment=/^#[^\s"'<>]+$/;
function safeValue(value:string){
  if(/\\|@import|expression\s*\(|javascript\s*:|vbscript\s*:/i.test(value))return false;
  for(const match of value.matchAll(/url\(\s*['"]?([^'"\s)]+)['"]?\s*\)/gi))if(!fragment.test(match[1]))return false;
  return !/url\(/i.test(value.replace(/url\(\s*['"]?#[^'"\s)]+['"]?\s*\)/gi,''));
}
const plugin=(sanitize:boolean, dimensions?:{width:number;height:number})=>({
  name:sanitize?'sanitize-logo':'inspect-logo',
  fn(root:any){
    function walk(parent:any){
      parent.children=parent.children.filter((node:any)=>{
        if(node.type!=='element')return node.type==='text'||!sanitize;
        if(sanitize&&node.name==='a')node.name='g';
        if(!tags.has(node.name)) {if(sanitize)return false;throw new Error(`Unsafe SVG element: ${node.name}`);}
        if(node.name==='svg'&&parent.type==='root'){
          const box=(node.attributes.viewBox??'').trim().split(/[\s,]+/).map(Number);
          const length=(value:string)=>/^\d+(?:\.\d+)?(?:px)?$/.test(value??'')?Number(value.replace('px','')):NaN;
          const width=box.length===4?box[2]:length(node.attributes.width),height=box.length===4?box[3]:length(node.attributes.height);
          if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw new Error('SVG needs positive intrinsic dimensions/viewBox');
          if(!node.attributes.viewBox&&sanitize)node.attributes.viewBox=`0 0 ${width} ${height}`;
          if(dimensions)Object.assign(dimensions,{width,height});
          if(sanitize)node.attributes.xmlns='http://www.w3.org/2000/svg';
        }
        for(const [name,raw]of Object.entries(node.attributes)){
          const value=String(raw),local=name.split(':').at(-1)!.toLowerCase();
          let safe=!local.startsWith('on')&&!['src','srcdoc','base'].includes(local)&&safeValue(value);
          if(local==='href')safe=fragment.test(value)||(['image','feImage'].includes(node.name)&&/^data:image\/(png|webp);base64,[A-Za-z0-9+/=\s]+$/.test(value));
          if(sanitize&&local==='href'&&!safe&&['use','image','feImage'].includes(node.name))throw new Error('External SVG artwork must be acquired and embedded before ingestion');
          if(name==='xmlns')safe=value==='http://www.w3.org/2000/svg';
          if(name.startsWith('xmlns:'))safe=name==='xmlns:xlink'&&value==='http://www.w3.org/1999/xlink';
          if(!safe){if(sanitize)delete node.attributes[name];else throw new Error(`Unsafe SVG attribute: ${name}`);}
        }
        walk(node);return true;
      });
    }
    walk(root);
    const svg=root.children.find((node:any)=>node.type==='element');if(!svg||svg.name!=='svg')throw new Error('Invalid SVG root');
  },
});
export function inspectSvg(bytes:Buffer){
  const text=bytes.toString('utf8');if(/<!DOCTYPE|<!ENTITY/i.test(text))throw new Error('Unsafe SVG document declaration');
  const dimensions={width:0,height:0};
  try{optimize(text,{plugins:[plugin(false,dimensions)]});}catch(error){throw new Error(`Unsafe or invalid SVG: ${(error as Error).message}`);}
  return dimensions;
}
export function sanitizeSvg(bytes:Buffer){
  const source=bytes.toString('utf8');if(/<!DOCTYPE|<!ENTITY/i.test(source))throw new Error('SVG document declarations require editorial removal before ingestion');
  const result=optimize(source,{multipass:false,floatPrecision:5,plugins:[
    {name:'inlineStyles',params:{onlyMatchedOnce:false}},'convertStyleToAttrs',plugin(true),
    {name:'preset-default',params:{overrides:{cleanupIds:false,removeUnknownsAndDefaults:false}}},
  ]});
  const output=Buffer.from(result.data);inspectSvg(output);return output;
}
export function inspectWebp(bytes:Buffer){
  if(bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')throw new Error('Invalid WebP signature');
  for(let offset=12;offset+8<=bytes.length;){
    const kind=bytes.toString('ascii',offset,offset+4),size=bytes.readUInt32LE(offset+4),start=offset+8;
    if(start+size>bytes.length)throw new Error('Truncated WebP chunk');
    if(kind==='VP8X'&&size>=10)return{width:1+bytes.readUIntLE(start+4,3),height:1+bytes.readUIntLE(start+7,3)};
    if(kind==='VP8L'&&size>=5&&bytes[start]===47){const bits=bytes.readUInt32LE(start+1);return{width:1+(bits&16383),height:1+((bits>>>14)&16383)};}
    if(kind==='VP8 '&&size>=10&&bytes.toString('hex',start+3,start+6)==='9d012a')return{width:bytes.readUInt16LE(start+6)&16383,height:bytes.readUInt16LE(start+8)&16383};
    offset=start+size+(size%2);
  }throw new Error('WebP has no image dimensions');
}
export async function validateImageIntegrity(bytes:Buffer){
  const image=sharp(bytes,{failOn:'error',limitInputPixels:24_000_000});
  const metadata=await image.metadata();
  if(metadata.pages&&metadata.pages>1)throw new Error('Animated logos require a reviewed static official variant');
  const {data,info}=await image.resize({width:1200,height:800,fit:'inside',withoutEnlargement:true}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  let visible=false;for(let i=3;i<data.length;i+=info.channels)if(data[i]>0){visible=true;break;}
  if(!visible)throw new Error('Logo is entirely transparent');
  return metadata;
}
export async function optimizeOfficialAsset(original:Buffer){
  const text=original.subarray(0,300).toString('utf8');
  if(/<svg\b|<\?xml/.test(text)){
    const bytes=sanitizeSvg(original);await validateImageIntegrity(bytes);
    if(bytes.length>250_000)throw new Error('Sanitized SVG exceeds 250 KB; select a simpler official variant');
    return{bytes,extension:'svg',...inspectSvg(bytes),method:'SVG sanitized; CSS inlined; structural optimization at five-decimal precision'};
  }
  const metadata=await validateImageIntegrity(original);
  const source=sharp(original,{failOn:'error',limitInputPixels:24_000_000});
  let pipeline=source.rotate();let resized=false;
  if((metadata.width??0)>1800||(metadata.height??0)>1200){pipeline=pipeline.resize({width:1800,height:1200,fit:'inside',withoutEnlargement:true});resized=true;}
  let bytes=await pipeline.clone().png({compressionLevel:9,adaptiveFiltering:true,palette:false}).toBuffer(),extension='png';
  const webp=await pipeline.clone().webp({lossless:true,effort:6}).toBuffer();
  if(webp.length<bytes.length){bytes=webp;extension='webp';}
  if(bytes.length>250_000){
    bytes=await sharp(original,{failOn:'error',limitInputPixels:24_000_000}).rotate().resize({width:1200,height:800,fit:'inside',withoutEnlargement:true}).webp({lossless:true,effort:6}).toBuffer();extension='webp';resized=true;
  }
  if(bytes.length>250_000)throw new Error('Optimized image exceeds 250 KB; choose a smaller official variant');
  const final=await validateImageIntegrity(bytes);
  return{bytes,extension,width:final.width!,height:final.height!,method:`${extension.toUpperCase()} lossless encoding${resized?`; proportional high-quality resize to ${final.width} × ${final.height}`:''}; metadata removed`};
}
