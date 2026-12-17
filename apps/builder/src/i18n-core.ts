/** Only source template literals enter these functions; interpolated CV data stays opaque. */
export const normalizeMessage = (value: string): string => value.replace(/&(?:amp|lt|gt|quot|#39|middot|nbsp);/g,
  token => ({"&amp;":"&","&lt;":"<","&gt;":">","&quot;":'"',"&#39;":"'","&middot;":"·","&nbsp;":" "})[token] ?? token).replace(/\s+/g," ").trim();
export const escapeUi = (value: string): string => value.replace(/[&<>"']/g,
  token => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[token]!);
const hasWords = (value: string): boolean => /[A-Za-z]{2}/.test(value.replace(/\{(?:\d+|code\d+)\}/g,""));
const stable = new Set(["regularcv.com","regularcv","Patefona","Valve","Clean","1926 Valve","PREVIEW · regularcv.com"]);

export function templatePattern(parts: readonly string[]): string {
  return parts.map((part,index)=>index ? "{"+(index-1)+"}"+part : part).join("");
}

export function mapUiPattern(pattern: string, translate: (source: string)=>string): string {
  const code: string[]=[];
  pattern=pattern.replace(/<code\b[^]*?<\/code>/g,value=>"{code"+(code.push(value)-1)+"}");
  const result=pattern.replace(/<[^>]*>|[^<]+/g,part=>{
    if(part.startsWith("<")) return part.replace(/(aria-label|alt|title|placeholder)="([^"]*)"/g,(attribute,name,raw)=>{
      // Example CVs and email addresses are sample data, not interface copy.
      if(name==="placeholder" && /@|Priya|&#10;/.test(raw)) return attribute;
      const source=normalizeMessage(raw);
      return hasWords(source) ? name+'="'+escapeUi(translate(source))+'"' : attribute;
    });
    const source=normalizeMessage(part);
    if(!hasWords(source) || stable.has(source)) return part;
    const leading=part.match(/^\s*/)?.[0] ?? "";
    const trailing=part.match(/\s*$/)?.[0] ?? "";
    return leading+escapeUi(translate(source))+trailing;
  });
  return result.replace(/\{code(\d+)\}/g,(_,index)=>code[Number(index)]!);
}

export function uiPatternKeys(pattern: string): string[] {
  const keys: string[]=[];
  mapUiPattern(pattern,key=>{keys.push(key);return key;});
  return keys;
}

export function fillPattern(pattern: string, values: readonly unknown[]): string {
  return pattern.replace(/\{(\d+)\}/g,(_,index)=>String(values[Number(index)]));
}
