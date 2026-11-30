// Project Kandi - ícones do menu lateral, redesenhados traço a traço a partir do zoom do Hexium (contorno grosso, pontas arredondadas).
// Cada ícone usa um viewBox de 440x440 centrado no desenho, então a espessura do traço (32, definida no CSS) fica igual em todos.
// A cor rosa vem do CSS (currentColor). Para trocar um ícone, edite o "d" correspondente.
window.KANDI_ICONS = (function () {
  function I(cx, cy, d) { return { vb: (cx - 220) + " " + (cy - 220) + " 440 440", d: d }; }
  return {
    home: I(262, 220, '<path d="M86 212L262 62L438 212H398V378H298V262H224V378H126V212Z"/>'),
    user: I(264, 229, '<circle cx="260" cy="120" r="76"/><path d="M150 258Q260 232 380 258Q392 262 394 280L402 366Q262 440 126 366L134 280Q136 262 150 258Z"/>'),
    msg: I(264, 164, '<path d="M96 12H432V252H322L262 316L202 252H96Z"/><path d="M160 100H370M160 160H370"/>'),
    friends: I(260, 190, '<circle cx="200" cy="76" r="62"/><path d="M110 218Q200 196 290 218Q304 224 306 244L316 330Q200 392 90 330L98 244Q100 224 110 218Z"/><path d="M312 18Q388 36 376 102Q368 140 336 168Q410 192 426 292L392 338"/>'),
    avatar: I(265, 240, '<circle cx="215" cy="105" r="48"/><path d="M270 200H95V255H150L118 408H178L222 312"/><path d="M232 408L260 336Q275 312 305 312Q352 320 345 372Q335 400 232 408Z"/><path d="M432 108H400L295 262L375 296Z"/>'),
    pack: I(264, 220, '<path d="M205 85Q205 38 265 38Q325 38 325 85"/><path d="M140 390V150Q140 105 190 102H340Q388 105 388 150V390Z"/><path d="M140 170Q140 238 215 246H315Q388 238 388 170"/><path d="M200 250V282M325 250V282"/>'),
    trade: I(270, 230, '<path d="M135 235V150L195 100H288L295 52L440 185H198Z"/><path d="M85 275H330L385 228V305L330 355H225L230 408Z"/>'),
    groups: I(263, 212, '<circle cx="263" cy="128" r="63"/><path d="M195 240Q263 226 335 240Q352 246 355 270L365 330Q263 385 163 330L171 272Q174 247 195 240Z"/><path d="M155 110Q112 135 125 180Q135 205 173 208"/><path d="M371 110Q414 135 402 180Q392 205 354 208"/><path d="M175 212Q108 235 92 295L125 315"/><path d="M352 212Q420 235 435 295L402 316"/>'),
    forum: I(260, 222, '<path d="M92 82H360V272H215V355L135 275H92Z"/><path d="M400 212H435V328H385L330 372V322H275"/>'),
    mega: I(268, 210, '<path d="M122 150L150 172H186L412 62V352L186 255H150L122 272Z"/><path d="M160 262V318L262 372L292 302"/>'),
    bag: I(265, 217, '<path d="M200 205V105Q200 42 262 42Q325 42 325 105V205"/><path d="M152 152H380L392 392H138Z"/>')
  };
})();
