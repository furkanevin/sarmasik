import {fittings} from './fittings.js'
import {pumpRoom} from './pump-models.js'
import {workshop,cart} from './workshop-models.js'
import {infirmary} from './infirmary-models.js'

export function services(k,scene){
 k.fit=fittings(k)
 // Kalıntılar kapı eksenini kesmez.
 cart(k,-1.24,-8.37,-.18,false)
 cart(k,6.43,-1.44,.32,true)
 k.start(()=>workshop(k))
 k.flush('Atölye')
 const leaf=infirmary(k,scene)
 pumpRoom(k,scene)
 return leaf
}
