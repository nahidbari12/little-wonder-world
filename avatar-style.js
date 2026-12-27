export const AVATAR_KEY='wonder-avatar-v1',BOY_KEY='wonder-boy-style-v1';
export const BOY_CHOICES={
 hair:['Tousled','Side sweep','Curly top','Spiky','Short crop','Fluffy'],
 hairColor:['Deep brown','Chestnut','Golden','Auburn','Lavender','Rose'],
 skin:['Peach','Warm','Honey','Bronze','Cocoa','Deep'],
 outfit:['Explorer','Sunny adventurer','Sky sailor','Berry hoodie','Star overalls','Cozy pajamas','Rose jacket','Space explorer','Ocean overalls','Sunshine tee','Playday sports','Rainbow hero'],
 shoes:['Pink','Lilac','Cream','Blue','Gold','Mint'],
 accessory:['None','Adventure cap','Crown','Headband','Glasses','Star wand']
};
export const BOY_DEFAULT={hair:0,hairColor:1,skin:2,outfit:4,shoes:3,accessory:0,makeup:0,nails:0,boy:true};
export function normalizeBoy(raw={}){
 const s={...BOY_DEFAULT};for(const [key,options] of Object.entries(BOY_CHOICES)){const v=raw?.[key];if(Number.isFinite(+v)&&v!==null&&v!==undefined)s[key]=Math.max(0,Math.min(options.length-1,Math.floor(+v)))}return s;
}
export function selectedAvatar(raw){return raw==='boy'?'boy':'girl'}
