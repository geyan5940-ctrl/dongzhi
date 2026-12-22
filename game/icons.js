// Hand-drawn miniatures on the five recipe tabs, followed by the control glyphs.
const icon = (()=>{
  const drawings={
    flour:`<path fill="#f5c373" d="M19 14L14 6Q19 3 24 6Q30 1 34 5L33 14Q47 26 42 38Q40 45 22 43Q4 43 6 34Q7 24 19 14Z"/>
      <path stroke="#a75a29" d="M17 13Q26 16 34 13M20 8L24 13M31 9L29 13M12 32Q12 27 17 22"/>
      <path fill="#f9edd2" d="M21 34Q21 16 38 20Q48 22 47 34Z"/><path fill="#fffced" d="M8 40Q13 35 20 35Q21 27 29 29Q37 29 40 38L45 40Q40 46 11 44Z"/>
      <path stroke="#bd7a40" d="M27 34L29 33M36 37L37 38M17 40H20"/>`,
    knead:`<path fill="#fff2bf" d="M6 28Q3 16 15 14Q19 3 33 10Q45 10 42 28Z"/><path stroke="#c18a46" d="M15 14Q21 14 26 18M32 10Q27 11 26 13"/>
      <path fill="#77b8be" d="M3 24H45Q43 38 30 40H18Q6 37 3 24Z"/><path fill="#f4d184" d="M16 40H32V44H16Z"/><path stroke="#fff1cc" d="M11 30H37M21 34H27"/>`,
    mix:`<path fill="#e4a073" d="M3 36L19 31L44 32L46 38L41 41H4Z"/><path fill="#8bb547" d="M8 34L3 25Q4 21 8 24Q13 24 10 31Q16 25 19 31L18 34Z"/>
      <path fill="#b8c9cf" d="M9 6L33 15L28 29L6 20Q3 17 9 6Z"/><path fill="#ad6142" d="M32 14L45 19Q47 22 43 25L30 20Z"/>
      <path stroke="white" d="M11 17L25 22"/><path fill="#f08764" d="M21 33L23 29L29 31L30 33M35 34L38 29L42 33"/>`,
    wrap:`<path fill="#ffda85" d="M3 30Q1 24 7 22Q5 16 12 15Q13 8 19 11Q23 4 29 11Q36 8 37 16Q44 14 43 24Q49 29 43 33Z"/>
      <path fill="#fff1c7" d="M2 31Q6 29 10 23Q24 7 38 23Q40 28 46 29Q45 41 24 41Q6 41 2 31Z"/><path d="M12 15L15 19M19 11L21 16M29 11L28 16M37 16L34 19M7 23L10 24M43 24L40 25"/><path stroke="white" stroke-width="3" d="M14 25Q19 19 25 20"/>`,
    boil:`<path stroke="#e1ae75" d="M16 15Q9 11 15 6M25 13Q19 9 25 4M33 15Q28 11 34 6"/>
      <path fill="#ffd993" d="M7 23Q9 15 17 19Q22 13 27 20Q37 15 41 23Z"/><path d="M11 26Q-2 19 2 29L12 32M37 26Q50 19 46 29L36 32"/>
      <path fill="#cb5741" d="M7 23H41L39 35Q38 41 31 41H18Q9 41 8 34Z"/><path fill="#fed185" d="M6 22H42V26H6Z"/><path stroke="#fff8cd" d="M13 31Q13 36 18 36"/>`
  };
  const glyphs={
    volume:'<path d="M11 4 5.7 9H3v6h2.7L11 20zM15 9q3 3 0 6M18 5q7 7 0 14"/>',
    mute:'<path d="M11 4 5.7 9H3v6h2.7L11 20zM16 9l6 6m0-6-6 6"/>',
    book:'<path d="M12 6Q8 3 2.5 5v14Q8 17 12 20Q16 17 21.5 19V5Q16 3 12 6V20M6 9h2.5M6 12h2.5M15.5 9H18M15.5 12H18"/>',
    gear:'<path d="m10 2-.7 2.4-2 .9L5 4.2 2.7 8l1.8 1.8v4.4L2.7 16 5 19.8l2.3-1.1 2 .9L10 22h4l.7-2.4 2-.9 2.3 1.1 2.3-3.8-1.8-1.8V9.8L21.3 8 19 4.2l-2.3 1.1-2-.9L14 2z"/><circle cx="12" cy="12" r="3.4"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>',right:'<path d="M4 12h15m-6-6 6 6-6 6"/>',down:'<path d="M12 4v15m-6-6 6 6 6-6"/>',
    check:'<path d="m4 12 5 5L20 6" stroke-width="3"/>',undo:'<path d="M4 4v6h6M4 10a8.1 8.1 0 1 1 .5 6"/>',
    finger:'<path d="M8.4 11.8V4a1.6 1.6 0 0 1 3.2 0v6-1.2a1.6 1.6 0 0 1 3.2 0v1.6a1.6 1.6 0 0 1 3.2 0v1.7a1.6 1.6 0 0 1 3.2 0v2.3Q21 22 15 22h-2.5q-3 0-5.2-3l-4.7-6.1c-1.6-2.1.7-4.4 2.9-2.2L8.4 14z"/>',
    plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
    save:'<path d="M12 2v13m-5-5 5 5 5-5M3 15v5h18v-5"/>',pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',
    expand:'<path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/>',
    snow:'<path d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M4 10l4-1-1-4M7 19l1-4-4-1M9 20l3-3 3 3M20 14l-4 1 1 4M17 5l-1 4 4 1"/>',
    flame:'<path d="M8 21Q1 17 6 9L9 13Q13 9 11 2Q23 10 18 18Q17 20 14 21Q17 16 12 13Q13 18 8 21Z"/>',
    drop:'<path d="M12 2Q-2 17 9 21Q15 23 19 16Q21 12 12 2Z"/><path d="M8 14q0 3 3 3"/>'
  };
  return name=>`<svg class="icon ${drawings[name]?'mini':''}" viewBox="0 0 ${drawings[name]?'48 48':'24 24'}" fill="none" stroke="${drawings[name]?'#682e19':'currentColor'}" stroke-linecap="round" stroke-linejoin="round" stroke-width="${drawings[name]?2.15:2}" aria-hidden="true">${drawings[name]||glyphs[name]||''}</svg>`;
})();
