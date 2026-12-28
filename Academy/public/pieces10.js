const shapes={
 p:'<path d="M18 37Q18 32 22 28L21 23A8 8 0 1 1 29 23L28 28Q32 32 32 37Z"/>',
 r:'<path d="M13 9H19V14H22V9H28V14H31V9H37V20L33 23V33L36 37H14L17 33V23L13 20Z"/><path d="M14 20H36M18 24H32M17 33H33"/>',
 b:'<circle cx="25" cy="8" r="3"/><path d="M16 29Q9 22 25 10Q41 22 34 29L31 32L36 37H14L19 32Z"/><path d="M29 15L23 23M17 28H33M19 32H31"/>',
 n:'<path d="M14 37Q15 31 23 26L26 20L16 26Q9 27 10 21L18 11L17 5L24 9Q38 7 38 37Z"/><path d="M27 13Q35 17 33 32"/><circle cx="20" cy="15" r="1.2" fill="currentColor"/>',
 q:'<path d="M15 30L8 14L18 21L16 10L23 20L25 7L28 20L35 10L32 21L42 14L35 30L32 33L36 37H14L18 33Z"/>'+[[8,14],[16,10],[25,7],[35,10],[42,14]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="2.5"/>').join('')+'<path d="M15 30Q25 26 35 30M18 33H32"/>',
 k:'<path stroke-width="3" d="M25 4V16M20 8H30"/><path d="M15 30C1 15 15 11 25 20C35 11 49 15 35 30L32 33L36 37H14L18 33Z"/><path d="M25 20V28M15 30Q25 26 35 30M18 33H32"/>'
}
function icon(p){
 let w=p.color==='w'
 return '<svg aria-hidden="true" viewBox="0 0 50 50" stroke="#12251f" stroke-linejoin="round" stroke-linecap="round" stroke-width="2" color="#13231c" fill="'+(w?'#fffef6':'#172822')+'">'+shapes[p.type].replace(/<path d="([^"]+)"\/>$/,(a,b)=>b.endsWith('Z')?a:'<path stroke="'+(w?'#172822':'#bdd0c4')+'" fill="none" d="'+b+'"/>')+'<path d="M14 37H36L39 43H11Z"/><path stroke="'+(w?'#172822':'#bdd0c4')+'" d="M15 37H35"/>'+(p.type==='n'?'<circle fill="'+(w?'#172822':'white')+'" stroke="none" cx="20" cy="15" r="1.6"/>':'')+'</svg>'
}
