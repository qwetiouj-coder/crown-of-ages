export async function loadData(){
  return Object.fromEntries(await Promise.all(['names','balance','terrains','resources','buildings'].map(async key=>{
    const url=new URL('../data/'+key+'.json',import.meta.url)
    return [key,await (await fetch(url)).json()]
  })))
}
