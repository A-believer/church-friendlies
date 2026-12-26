// Editable 4:5 Church Battle campaign flyer.
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

const out = path.join(process.cwd(), 'public', 'promos');
const mark = fs.readFileSync(path.join(process.cwd(), 'public', 'brand', 'mark.svg'), 'utf8')
  .replace(/<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500" viewBox="0 0 1200 1500">
<defs>
 <linearGradient id="bg" x2="0.9" y2="1"><stop stop-color="#241a36"/><stop offset=".52" stop-color="#7045A0"/><stop offset="1" stop-color="#342453"/></linearGradient>
 <linearGradient id="shade" x2="0" y2="1"><stop stop-color="#24182f" stop-opacity="0"/><stop offset=".23" stop-color="#21182e" stop-opacity=".86"/><stop offset="1" stop-color="#21182e"/></linearGradient>
 <linearGradient id="gold" x2="1" y2="1"><stop stop-color="#ffe5aa"/><stop offset="1" stop-color="#F4C98A"/></linearGradient>
 <linearGradient id="rival" x2="1" y2="1"><stop stop-color="#d98a51"/><stop offset="1" stop-color="#A35B37"/></linearGradient>
 <pattern id="paper" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 9L9 0" stroke="#f4c98a" stroke-opacity=".045"/></pattern>
 <filter id="shadow"><feGaussianBlur stdDeviation="12"/></filter>
</defs>
<rect width="1200" height="1500" fill="url(#bg)"/><rect width="1200" height="1500" fill="url(#paper)"/>
<!-- Header -->
<path d="M0 180H1200" stroke="#F4C98A" stroke-opacity=".38" stroke-width="2"/>
<g transform="translate(66 36) scale(.77)">${mark}</g>
<text x="168" y="111" fill="#F4C98A" font-family="Arial,sans-serif" font-size="34" font-weight="800" letter-spacing="2">CHURCH FRIENDLIES</text>
<path d="M1060 58v64m-16-32h32" stroke="#F4C98A" stroke-width="3" opacity=".8"/>
<!-- Split scene atmosphere and angular frame -->
<path d="M0 180H1200V1070L600 1225 0 1070Z" fill="#45305f"/>
<path d="M0 180L590 772 525 1116 0 1070Z" fill="#513873"/>
<path d="M1200 180L610 772 675 1116 1200 1070Z" fill="#613c50"/>
<path d="M600 186L600 984" stroke="#F4C98A" stroke-opacity=".34" stroke-width="3" stroke-dasharray="10 16"/>
<path d="M0 240L475 735M1200 240L725 735" stroke="#F4C98A" stroke-opacity=".18" stroke-width="3"/>
<!-- warm speed strokes -->
<g stroke="#F4C98A" stroke-width="5" opacity=".68"><path d="M62 448l252 154M74 485l176 104M1138 440L887 597M1126 484l-173 105"/></g>
<g stroke="#A35B37" stroke-width="8"><path d="M1076 366l55-31m-40 78 70-5M124 356l-42-26m42 77-72-7"/></g>
<!-- left player torso, hand, device -->
<ellipse cx="276" cy="819" rx="230" ry="125" fill="#100d19" opacity=".45" filter="url(#shadow)"/>
<path d="M36 830Q76 667 210 625Q288 598 369 661L452 842 0 987Z" fill="#342453" stroke="#171222" stroke-width="11"/>
<path d="M94 722Q161 635 246 650L291 718Q222 759 192 855L81 884Z" fill="#7045A0" stroke="#F4C98A" stroke-width="5"/>
<path d="M142 720Q116 647 158 575Q189 520 263 538Q331 556 336 629L309 713 253 756Z" fill="#e7b78e" stroke="#20172d" stroke-width="12"/>
<path d="M146 628Q132 548 206 517Q276 493 323 551L334 595Q270 568 231 591Q193 613 146 628Z" fill="#35263a" stroke="#20172d" stroke-width="10"/>
<path d="M163 648l43 4m38-17 39-9" stroke="#35263a" stroke-width="9" stroke-linecap="round"/>
<path d="M181 778Q245 743 307 770L402 830Q431 854 410 883Q389 907 362 890L268 845 206 871Z" fill="#d8a47f" stroke="#20172d" stroke-width="10"/>
<!-- right player -->
<ellipse cx="928" cy="819" rx="230" ry="125" fill="#100d19" opacity=".45" filter="url(#shadow)"/>
<path d="M1164 830Q1124 667 990 625Q912 598 831 661L748 842 1200 987Z" fill="#342453" stroke="#171222" stroke-width="11"/>
<path d="M1106 722Q1039 635 954 650L909 718Q978 759 1008 855L1119 884Z" fill="#A35B37" stroke="#F4C98A" stroke-width="5"/>
<path d="M1058 720Q1084 647 1042 575Q1011 520 937 538Q869 556 864 629L891 713 947 756Z" fill="#bd815f" stroke="#20172d" stroke-width="12"/>
<path d="M1054 628Q1068 548 994 517Q924 493 877 551L866 595Q930 568 969 591Q1007 613 1054 628Z" fill="#171923" stroke="#20172d" stroke-width="10"/>
<path d="M1037 648l-43 4m-38-17-39-9" stroke="#35263a" stroke-width="9" stroke-linecap="round"/>
<path d="M1019 778Q955 743 893 770L798 830Q769 854 790 883Q811 907 838 890L932 845 994 871Z" fill="#bd815f" stroke="#20172d" stroke-width="10"/>
<!-- tablets, aimed inward -->
<g transform="rotate(-10 395 868)"><rect x="290" y="820" width="202" height="126" rx="18" fill="#151322" stroke="#F4C98A" stroke-width="7"/><rect x="305" y="835" width="172" height="96" rx="9" fill="#f1d9ae"/><path d="M322 858h85m-85 16h125m-125 16h68" stroke="#7045A0" stroke-width="7" stroke-linecap="round"/><circle cx="454" cy="899" r="9" fill="#A35B37"/></g>
<g transform="rotate(10 805 868)"><rect x="708" y="820" width="202" height="126" rx="18" fill="#151322" stroke="#F4C98A" stroke-width="7"/><rect x="723" y="835" width="172" height="96" rx="9" fill="#f1d9ae"/><path d="M740 858h85m-85 16h125m-125 16h68" stroke="#A35B37" stroke-width="7" stroke-linecap="round"/><circle cx="872" cy="899" r="9" fill="#7045A0"/></g>
<!-- shared countdown and close score -->
<circle cx="600" cy="495" r="115" fill="#241a36" stroke="#F4C98A" stroke-width="8"/>
<circle cx="600" cy="495" r="94" fill="none" stroke="#A35B37" stroke-width="8" stroke-dasharray="72 18 90 18 52 340" transform="rotate(-90 600 495)"/>
<text x="600" y="520" text-anchor="middle" fill="#fff1db" font-family="Georgia,serif" font-size="86" font-weight="bold">3</text>
<path d="M494 665h212" stroke="#F4C98A" stroke-width="3" opacity=".75"/>
<rect x="467" y="681" width="266" height="65" rx="32" fill="#241a36" stroke="#F4C98A" stroke-width="3"/>
<text x="600" y="724" text-anchor="middle" fill="#fff1db" font-family="Arial,sans-serif" font-size="29" font-weight="800" letter-spacing="4">8  —  7</text>
<path d="M565 787l22-22 17 21 23-35 30 38" fill="none" stroke="#A35B37" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
<!-- illustration to text vignette -->
<path d="M0 854Q245 920 600 898Q960 875 1200 840V1500H0Z" fill="url(#shade)"/>
<path d="M0 1110Q244 1038 600 1064Q960 1091 1200 1020V1500H0Z" fill="#21182e" opacity=".75"/>
<text x="600" y="1187" text-anchor="middle" fill="url(#gold)" font-family="Arial,sans-serif" font-size="96" font-weight="900" letter-spacing="2">CHURCH BATTLE</text>
<path d="M245 1224h710" stroke="#F4C98A" stroke-opacity=".5" stroke-width="2"/>
<text x="600" y="1295" text-anchor="middle" fill="#fff1db" font-family="Arial,sans-serif" font-size="35" font-weight="500">Can you beat your next rival?</text>
<rect x="378" y="1342" width="444" height="102" rx="51" fill="url(#gold)" stroke="#fff0c7" stroke-width="3"/>
<text x="600" y="1409" text-anchor="middle" fill="#342453" font-family="Arial,sans-serif" font-size="34" font-weight="900" letter-spacing="3">CHALLENGE NOW</text>
</svg>`;

(async () => {
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'church-battle-flyer.svg'), svg);
  await sharp(Buffer.from(svg)).png().toFile(path.join(out, 'church-battle-flyer.png'));
})();
