export function montantEligible(lignes:{product:{id:string;price:number};quantity:number}[],selection:unknown){
 if(!Array.isArray(selection)||selection.some(id=>typeof id!=='string'))return 0
 const ids=new Set(selection)
 return lignes.reduce((total,l)=>total+(!ids.size||ids.has(l.product.id)?l.product.price*l.quantity:0),0)
}
