'use strict'
// 3D props re-sculpted for the guild share their paths across game and codex.
// The replay prototypes can still use the original unmodified 72-piece set.
const newWares='W01 W02 W05 W06 W07 W10 W11 W12 W13 W14 W15 W16 W19 W20 W21 W22 W23 W24 A02 A03 A04 A05 A06 A07 R03 C02 C06 M01 M04 S09'
const goods=new Set(newWares.split(' '))
const stockArt=id=>(goods.has(id)?'wares/':'../UI/')+id+'.png'

