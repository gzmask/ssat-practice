// The two forms teach the same skill from different directions. The first
// option is the key; display order is generated once per session.
function form(prompt: string, choices: string, why: string) {
  return { prompt, options: choices.split('|'), why }
}
function skill(
  n: number,
  notes: string,
  first: ReturnType<typeof form>,
  second: ReturnType<typeof form>,
) {
  return { n, notes, forms: [first, second] }
}

export const topics = [
  skill(
    1,
    'A nuisance causes trouble. A menace goes further: it poses a threat.',
    form(
      'nuisance',
      'annoyance|threat|setback|quarrel|mistake',
      'A buzzing fly is a nuisance even if it cannot hurt you.',
    ),
    form(
      'irritation',
      'nuisance|injury|relief|puzzle|admiration',
      'An irritation gets on your nerves, like a squeaky chair.',
    ),
  ),
  skill(
    2,
    'An itinerary lays out a trip. A strategy is a plan for reaching a goal.',
    form(
      'itinerary',
      'travel plan|ticket price|holiday home|travel diary|road sign',
      'An itinerary lists where you will go and when, not what you did afterward.',
    ),
    form(
      'agenda',
      'schedule|argument|summary|invitation|attendance',
      'An agenda orders a meeting’s events as an itinerary orders a trip’s stops.',
    ),
  ),
  skill(
    3,
    'Oblivious describes a failure to notice. Aloof describes keeping a distance from others.',
    form(
      'oblivious',
      'unmindful|unfriendly|undecided|unwilling|unlikely',
      'Someone oblivious to a ringing phone does not notice it.',
    ),
    form(
      'unaware',
      'oblivious|cautious|unpopular|unfair|remote',
      'An unaware reader may not even hear the school bell.',
    ),
  ),
  skill(
    4,
    'Devious means sly or dishonest. Loathsome means disgusting. Unsightly is about appearance, not character.',
    form(
      'despicable',
      'contemptible|sneaky|unattractive|enormous|dutiful',
      'A despicable act deserves disgust or contempt. It need not involve trickery.',
    ),
    form(
      'loathsome',
      'revolting|indirect|uninvited|careless|clumsy',
      'Something loathsome inspires strong disgust, not just mild disapproval.',
    ),
  ),
  skill(
    5,
    'Mandatory means you must do it. Approval gives permission, not an obligation.',
    form(
      'mandatory',
      'compulsory|permitted|likely|useful|usual',
      'A mandatory safety drill is one everyone must attend.',
    ),
    form(
      'obligatory',
      'required|customary|advisable|acceptable|voluntary',
      'An obligation is a duty, not just a good idea.',
    ),
  ),
  skill(
    6,
    'To validate is to establish validity. To hypothesize is to suggest a possible explanation.',
    form(
      'validate',
      'confirm|describe|question|replace|announce',
      'Independent measurements can confirm that a result is reliable.',
    ),
    form(
      'authenticate',
      'verify|translate|display|copy|invent',
      'To authenticate a painting is to check that it is genuine.',
    ),
  ),
  skill(
    7,
    'Forthright means frank. Splendid means excellent. Guarded speech holds things back.',
    form(
      'candid',
      'frank|admirable|cautious|loud|dismayed',
      'A candid review tells the truth, even if the review is far from glowing.',
    ),
    form(
      'forthright',
      'outspoken|polished|delighted|reserved|careless',
      'A forthright speaker says what they think directly.',
    ),
  ),
  skill(
    8,
    'Liberate means set free. Exile means force someone away from home; the two actions are not synonyms.',
    form(
      'exile',
      'expel|release|conceal|welcome|occupy',
      'As a verb, exile means to send someone away, often from a country.',
    ),
    form(
      'liberate',
      'free|banish|capture|relocate|occupy',
      'To liberate a captive is to give them freedom, not send them away.',
    ),
  ),
  skill(
    9,
    'A treaty is a formal pact, often between nations.',
    form(
      'pact',
      'agreement|proposal|warning|dispute|announcement',
      'Both sides agree to the terms of a pact. A proposal may still be under discussion.',
    ),
    form(
      'accord',
      'agreement|command|argument|request|prediction',
      'When two groups reach an accord, they agree.',
    ),
  ),
  skill(
    10,
    'Paltry means pitifully small or inadequate. Elongate changes length, not value.',
    form(
      'elongate',
      'extend|enlarge evenly|divide|flatten|contract',
      'Elongating a shadow makes it longer, not necessarily bigger in every direction.',
    ),
    form(
      'paltry',
      'measly|lengthy|impressive|plentiful|narrow',
      'A paltry allowance is so small that it hardly helps.',
    ),
  ),
  skill(
    11,
    'Fickle means changeable. Impulsive means acting without thinking. Fallow land is left uncultivated. Evanescent things soon fade.',
    form(
      'ephemeral',
      'short-lived|rash|changeable|uncultivated|unruly',
      'A soap bubble is ephemeral because it lasts only a moment. Think duration, not decisions.',
    ),
    form(
      'evanescent',
      'fleeting|impulsive|unpredictable|idle|permanent',
      'An evanescent rainbow quickly disappears; its colors do not have to change.',
    ),
  ),
  skill(
    12,
    'The electorate is the voting population. An epoch is an era. An enigma is a mystery. A congregation is a gathered group.',
    form(
      'throng',
      'crowd|riddle|era|election|profession',
      'A throng of fans packs the gate. The word points to the people together.',
    ),
    form(
      'congregation',
      'assembly|mystery|century|ballot|solitude',
      'People who congregate gather in one place, forming a congregation.',
    ),
  ),
  skill(
    13,
    'An epitome is a perfect example. Hubbub is noisy activity, not the best example of something.',
    form(
      'hubbub',
      'uproar|model|sequence|advice|agreement',
      'Many excited voices at once can make a hubbub.',
    ),
    form(
      'epitome',
      'perfect example|loud protest|opening sentence|musical score|careful plan',
      'The epitome of patience is someone who shows that quality especially well.',
    ),
  ),
  skill(
    14,
    'Forlorn means sad and lonely. Indignation has an extra ingredient: a sense that something is unfair.',
    form(
      'indignant',
      'outraged|lonely|welcoming|adequate|envious',
      'Someone blamed unfairly may be indignant: angry at the injustice.',
    ),
    form(
      'forlorn',
      'desolate|resentful|satisfied|furious|generous',
      'A forlorn figure looks abandoned or deeply sad rather than angry.',
    ),
  ),
  skill(
    15,
    'Destitute means extremely poor. Vigorous means energetic. Obsolete describes something no longer in use.',
    form(
      'obsolete',
      'outmoded|energetic|penniless|delayed|indistinct',
      'A working device can be obsolete if newer technology has replaced it.',
    ),
    form(
      'destitute',
      'impoverished|old-fashioned|lively|obstructed|worn',
      'A destitute family lacks basic necessities; the word is about poverty, not age.',
    ),
  ),
  skill(
    16,
    'A coalition is an alliance. A diatribe is a harsh verbal attack. Both a tirade and a diatribe involve words, not a team.',
    form(
      'tirade',
      'rant|alliance|effort|worry|truce',
      'A tirade is a long outburst of angry criticism.',
    ),
    form(
      'diatribe',
      'verbal attack|joint effort|peace treaty|brief attempt|private worry',
      'A diatribe attacks someone in forceful speech or writing.',
    ),
  ),
  skill(
    17,
    'Encompass can mean surround physically or include as part of a larger scope.',
    form(
      'encompass',
      'encircle|guide|pledge|energize|supply',
      'Walls that encompass a garden go all the way around it.',
    ),
    form(
      'comprise',
      'include|separate|inspire|promise|arrange',
      'The course can comprise several units: those units are part of the whole.',
    ),
  ),
  skill(
    18,
    'Akin can mean related by family or similar in nature.',
    form(
      'akin',
      'similar|fragile|formal|distant|equal-sized',
      'A grin is akin to a smile: the expressions resemble each other.',
    ),
    form(
      'kindred',
      'related|delicate|certain|ornate|generous',
      'Kindred spirits share similar interests or attitudes.',
    ),
  ),
  skill(
    19,
    'Bashful means shy. Glean is a verb: first used for collecting leftover grain, now also for finding bits of information.',
    form(
      'glean',
      'collect|avoid|embellish|invent|scatter',
      'A detective gleans facts from interviews, gathering them a little at a time.',
    ),
    form(
      'gather',
      'glean|dread|adjust|uproot|dismiss',
      'You can gather clues from a diary by piecing together small details.',
    ),
  ),
  skill(
    20,
    'Flaccid means limp, without firmness. Overt means out in the open. Scant and meager describe how little there is.',
    form(
      'scant',
      'scarce|limp|obvious|bright|crooked',
      'Scant evidence means there is very little evidence, not that it is public.',
    ),
    form(
      'meager',
      'sparse|floppy|visible|colorful|ample',
      'A meager harvest yields too little to feed everyone.',
    ),
  ),
  skill(
    21,
    'Annex means add or take over territory. Tenacious means persistent. A jeer is a mocking remark.',
    form(
      'taunt',
      'mock|attach|remember|resist|praise',
      'To taunt someone is to tease them cruelly, often to provoke a reaction.',
    ),
    form(
      'jeer',
      'scoff|annex|persist|recall|applaud',
      'To jeer at a player is to ridicule them, not cheer for them.',
    ),
  ),
  skill(
    22,
    'Vilify means speak viciously about. Admonish means warn or scold. Lionize means treat as a celebrity.',
    form(
      'venerate',
      'revere|notice|criticize|warn|investigate',
      'To venerate a person is to hold them in deep respect. Observing them is not enough.',
    ),
    form(
      'lionize',
      'celebrate|vilify|admonish|recognize|inspect',
      'To lionize a hero is to shower them with admiration, not just notice who they are.',
    ),
  ),
  skill(
    23,
    'Mollify means calm someone. Ratify means approve formally. A bequest is a gift left in a will.',
    form(
      'abdicate',
      'relinquish power|approve formally|settle a dispute|calm a crowd|leave a gift',
      'A monarch who abdicates gives up the throne. Ratifying a law is an act of approval.',
    ),
    form(
      'relinquish',
      'give up|sign off on|pass down by will|argue over|take control of',
      'You relinquish a claim when you stop insisting it is yours.',
    ),
  ),
  skill(
    24,
    'Curtail means cut short. Sully means stain a reputation. Compress means pack into less space. Prolong means extend.',
    form(
      'truncate',
      'cut short|extend|scatter|disgrace|squeeze together',
      'A truncated story has its ending cut off. A compressed story may keep all its events.',
    ),
    form(
      'curtail',
      'reduce|prolong|tarnish|distribute|combine',
      'A storm can curtail a trip by forcing an early return.',
    ),
  ),
  skill(
    25,
    'Portend means signal a future event. Gaunt means very thin, often from hunger or illness.',
    form(
      'augment',
      'increase|predict|diminish|postpone|advance in time',
      'Adding lamps augments the light in a room. The amount goes up.',
    ),
    form(
      'portend',
      'foreshadow|expand|reduce|arrange|prevent',
      'Dark clouds may portend rain: they suggest what is coming.',
    ),
  ),
  skill(
    26,
    'Derogatory means insulting. Brash means boldly rude. Haughty means arrogant. Intransigent means unwilling to compromise.',
    form(
      'obstinate',
      'stubborn|insulting|arrogant|reckless|obedient',
      'An obstinate person will not budge. Pride and rudeness are not required.',
    ),
    form(
      'intransigent',
      'unyielding|boastful|offensive|impulsive|compliant',
      'An intransigent negotiator refuses to compromise even after a fair offer.',
    ),
  ),
  skill(
    27,
    'Valiant means brave. Concerted means coordinated. Apathetic means not caring. Equivocal means unclear or open to different readings.',
    form(
      'ambivalent',
      'torn|indifferent|courageous|coordinated|certain',
      'You can feel excited and nervous about moving. Ambivalence is conflicting feelings, not a lack of feeling.',
    ),
    form(
      'equivocal',
      'ambiguous|fearless|uninterested|organized|definite',
      'An equivocal reply can be read two ways; an ambivalent person feels two ways.',
    ),
  ),
  skill(
    28,
    'Adhesive means sticky. Pompous means self-important. Noxious means harmful. The root morph points to shape.',
    form(
      'amorphous',
      'shapeless|sticky|conceited|toxic|precise',
      'An amorphous cloud lacks a definite outline. The prefix a- here means without.',
    ),
    form(
      'formless',
      'amorphous|adhesive|pompous|noxious|rigid',
      'An idea can be formless before it has a clear structure.',
    ),
  ),
  skill(
    29,
    'Defiant means openly resisting. Penitent means sorry for wrongdoing. Wily means cunning.',
    form(
      'contrite',
      'remorseful|rebellious|crafty|combative|worried',
      'A contrite student regrets what they did. Worry about being caught is not enough.',
    ),
    form(
      'penitent',
      'repentant|defiant|sly|feisty|anxious',
      'A penitent person feels genuine regret and may seek forgiveness.',
    ),
  ),
  skill(
    30,
    'Aloof means distant. Judicious means showing good judgment. Being prudent is about decisions, not social warmth.',
    form(
      'prudent',
      'sensible|detached|wasteful|wistful|gloomy',
      'Saving money for an emergency is prudent because it anticipates a possible need.',
    ),
    form(
      'judicious',
      'wise|unfriendly|nostalgic|extravagant|stern',
      'A judicious choice comes from weighing the evidence carefully.',
    ),
  ),

  skill(
    31,
    'Test the sentence “A ___ is a kind of ___.” A young animal is a life stage, not a breed.',
    form(
      'terrier : dog',
      'sparrow : bird|kitten : cat|forest : tree|horse : foal|fish : pond',
      'A terrier is a breed of dog; a sparrow is a kind of bird. A kitten grows up.',
    ),
    form(
      'maple : tree',
      'trout : fish|leaf : plant|garden : rose|pup : seal|oak : acorn',
      'A maple belongs to the tree category just as a trout belongs to the fish category.',
    ),
  ),
  skill(
    32,
    'Mortar binds bricks. A barrier blocks passage; to liberate is to free. A gap is a particular kind of space.',
    form(
      'gap : opening',
      'sonnet : poem|brick : mortar|floor : ceiling|poem : rhyme|pond : frog',
      'A gap is a type of opening and a sonnet is a type of poem. Opposite locations do not fit.',
    ),
    form(
      'strait : waterway',
      'granite : rock|mountain : valley|barrier : passage|compass : north|fruit : apple',
      'A strait is one kind of waterway. Granite is one kind of rock. Fruit to apple reverses the order.',
    ),
  ),
  skill(
    33,
    'Vigorous means energetic. Weary means tired. Dejected means downhearted. Check for contrast rather than similarity.',
    form(
      'vigorous : exhausted',
      'cheerful : dejected|honest : sincere|puzzled : confused|tired : weary|eager : willing',
      'The first pair contrasts high and low energy. Cheerful and dejected contrast high and low spirits.',
    ),
    form(
      'spirited : listless',
      'alert : drowsy|genuine : real|weary : tired|calm : quiet|brave : bold',
      'Spirited and listless point in opposite directions, just like alert and drowsy.',
    ),
  ),
  skill(
    34,
    'Avid means very enthusiastic. Grieve means feel sorrow. A physical part belongs to a larger object.',
    form(
      'petal : blossom',
      'spoke : wheel|garden : tulip|avid : eager|bike : ride|seed : soil',
      'A petal forms part of a blossom. A spoke forms part of a wheel. A garden contains flowers, not the reverse.',
    ),
    form(
      'chapter : novel',
      'verse : song|rose : garden|clock : hand|writer : pen|shout : yell',
      'A chapter makes up part of a novel; a verse makes up part of a song. Clock to hand reverses the direction.',
    ),
  ),
  skill(
    35,
    'A drizzle is light rain; a deluge is a flood or downpour. Match the direction from mild to intense.',
    form(
      'drizzle : downpour',
      'breeze : gale|roar : whisper|snow : cold|rain : umbrella|spark : match',
      'A downpour is far heavier than a drizzle. A gale is much stronger than a breeze.',
    ),
    form(
      'stir : whisk vigorously',
      'walk : sprint|shout : murmur|eat : plate|pour : cup|sleep : rest',
      'The second action adds speed or force. Sprinting is faster than walking; murmuring is quieter than shouting.',
    ),
  ),
  skill(
    36,
    'Dubious means doubtful. Fathom means understand. Ascend means go up. Perish means die.',
    form(
      'ascend : descend',
      'survive : perish|doubtful : dubious|fathom : grasp|depart : leave|climb : rise',
      'Going up and going down are opposite actions. Surviving and perishing are opposites too.',
    ),
    form(
      'accept : reject',
      'flourish : wither|doubt : question|praise : applaud|leave : depart|begin : embark',
      'Accept and reject oppose each other, as do thriving and wasting away.',
    ),
  ),
  skill(
    37,
    'Locomotion means movement from place to place. Match a condition with the ability it prevents, not a different sense.',
    form(
      'paralysis : movement',
      'blindness : sight|deafness : speech|fragrance : smell|hunger : food|quiet : music',
      'Paralysis can prevent movement. Blindness prevents sight. Deafness affects hearing, not necessarily speech.',
    ),
    form(
      'speechless : speak',
      'immobile : move|silent : hear|fragrant : smell|blind : listen|eager : wait',
      'Someone speechless cannot speak at that moment. An immobile object cannot move.',
    ),
  ),
  skill(
    38,
    'Identify the worker first, then a tool the worker uses. A workplace is not a tool.',
    form(
      'blacksmith : anvil',
      'surgeon : scalpel|coach : team|judge : court|piano : musician|mechanic : car',
      'A blacksmith works with an anvil, as a surgeon works with a scalpel. The car is what gets repaired.',
    ),
    form(
      'tailor : needle',
      'carpenter : saw|baker : bread|engine : car|scissors : barber|pilot : airport',
      'A tailor uses a needle. A carpenter uses a saw. Bread is a product, not the baker’s tool.',
    ),
  ),
  skill(
    39,
    'Minuscule means extremely small. Irate means extremely angry. Reversing the intensity is a common trap.',
    form(
      'small : microscopic',
      'hungry : ravenous|furious : angry|huge : large|cold : chilly|gloomy : glad',
      'Go from less to more intense. Ravenous means extremely hungry, while huge to large goes backward.',
    ),
    form(
      'angry : irate',
      'wet : drenched|enormous : big|tiny : small|elated : happy|silent : loud',
      'Irate intensifies angry; drenched intensifies wet. Check which word is stronger in each pair.',
    ),
  ),
  skill(
    40,
    'A sage person has wisdom. Dawdle means waste time; plagiarism is copying without credit. Frank means direct, not conniving or scheming.',
    form(
      'assured : confidence',
      'sage : wisdom|timid : boldness|frank : deceit|early : delay|careful : haste',
      'An assured person shows confidence. A sage person shows wisdom. Name the quality the adjective expresses.',
    ),
    form(
      'candid : honesty',
      'patient : tolerance|wise : folly|drowsy : alertness|rash : caution|cruel : kindness',
      'Candid speech shows honesty, just as patient behavior shows tolerance. The other pairs conflict.',
    ),
  ),
  skill(
    41,
    'Rue means regret. A worrywart worries a lot. Omit means leave out. A perfectionist wants every detail right.',
    form(
      'worry : worrywart',
      'boast : braggart|omit : perfectionist|cheat : victim|listen : speaker|paint : portrait',
      'Worrying is characteristic of a worrywart; boasting is characteristic of a braggart. A victim receives the action.',
    ),
    form(
      'torment : bully',
      'complain : grumbler|coach : player|rue : mistake|pause : speech|help : patient',
      'A bully typically torments others; a grumbler typically complains. Ask who performs the action.',
    ),
  ),
  skill(
    42,
    'Locate the point of connection and the part it joins to the body.',
    form(
      'wrist : hand',
      'ankle : foot|thumb : palm|leg : knee|ear : sound|vein : blood',
      'The wrist joins the hand to the arm. The ankle joins the foot to the leg.',
    ),
    form(
      'hinge : door',
      'joint : limb|roof : attic|key : lock|room : building|shoe : sock',
      'A hinge lets a door pivot where it connects, as a joint does for a limb.',
    ),
  ),
  skill(
    43,
    'A skeptic doubts; pessimistic means expecting the worst. Inundate means flood; arid means dry. A barrage is a rapid onslaught; drenched means soaked.',
    form(
      'ravenous : feed',
      'parched : hydrate|soaked : drench|arid : dry|pessimistic : doubt|weary : exhaust',
      'Feeding relieves intense hunger; hydrating relieves thirst. Drenching would make wetness worse.',
    ),
    form(
      'hungry : satiate',
      'thirsty : quench|wet : saturate|dry : parch|angry : provoke|tired : drain',
      'To satiate is to satisfy hunger fully. To quench is to satisfy thirst. Look for relief, not an increase.',
    ),
  ),
  skill(
    44,
    'A novice is a beginner. Apathy means lack of interest. Find what the first word indicates is missing.',
    form(
      'novice : experience',
      'coward : courage|expert : skill|teacher : lesson|runner : speed|child : school',
      'A novice lacks experience in a field. A coward lacks courage. A school is a place, not a missing quality.',
    ),
    form(
      'apathy : interest',
      'ignorance : knowledge|fragility : weakness|wealth : money|fury : anger|generosity : giving',
      'Apathy is an absence of interest; ignorance is an absence of knowledge.',
    ),
  ),
  skill(
    45,
    'Abhor means hate intensely. Anguish is extreme distress. Rue means regret. Keep the stronger word first.',
    form(
      'abhor : dislike',
      'adore : like|whisper : shout|descent : climb|please : regret|tell : narrate',
      'To abhor is to dislike intensely. To adore is to like intensely. A whisper is weaker, not stronger.',
    ),
    form(
      'anguish : distress',
      'terror : fear|annoyance : rage|smile : joy|warmth : heat|grief : comfort',
      'Anguish is intense distress and terror is intense fear. Annoyance is milder than rage.',
    ),
  ),
  skill(
    46,
    'Hoard means stockpile; disseminate means spread widely. Bisect means cut into two equal parts. An on-ramp lets traffic enter.',
    form(
      'formula : compute',
      'map : navigate|hoard : distribute|line : bisect|question : answer|road : traffic',
      'You use a formula to compute and a map to navigate. The second word gives the purpose of the first.',
    ),
    form(
      'thermometer : measure',
      'sieve : separate|ice : melt|seed : grow|rumor : spread|path : wander',
      'A thermometer is designed for measuring, a sieve for separating. Melting is what ice does, not its purpose.',
    ),
  ),
  skill(
    47,
    'Aloof means socially distant. Vain and conceited both mean too proud. A heap describes a pile, not a synonym for rubble.',
    form(
      'aloof : detached',
      'vain : conceited|rubble : heap|red : rose|distant : nearby|dough : shape',
      'Each correct pair can describe the same personal trait with two near synonyms. A heap can contain many things.',
    ),
    form(
      'remote : distant',
      'malleable : pliable|stone : hard|vain : humble|ash : pile|smoke : fire',
      'Remote and distant mean much the same thing. Malleable and pliable both describe something easily shaped.',
    ),
  ),
  skill(
    48,
    'Astute means shrewd; reverence is deep respect. Laconic means brief in speech; loquacious means talkative. Altruism and beneficence involve helping others.',
    form(
      'indefatigable : stamina',
      'altruistic : selflessness|resilient : fragility|laconic : wordiness|terrified : courage|astute : reverence',
      'An indefatigable person seems never to tire and shows stamina. An altruistic person acts with selflessness.',
    ),
    form(
      'beneficent : kindness',
      'resilient : toughness|loquacious : silence|weary : vigor|timid : daring|shrewd : worship',
      'Beneficent actions show kindness. Resilience shows toughness, not fragility.',
    ),
  ),
  skill(
    49,
    'Jubilant means joyful. Obscurity means being little known. Sovereignty is supreme authority or independence. Prevention acts before harm; an antidote treats poisoning.',
    form(
      'vaccine : infection',
      'seat belt : injury|antidote : poisoning|thermometer : fever|cast : fracture|bandage : cut',
      'A vaccine reduces the risk of illness in advance. A seat belt reduces injury risk before a crash, unlike treatment afterward.',
    ),
    form(
      'sunscreen : sunburn',
      'helmet : head injury|ointment : rash|medicine : symptoms|sovereignty : independence|alarm : noise',
      'Sunscreen and a helmet are worn before danger to help prevent harm. Ointment treats an existing rash.',
    ),
  ),
  skill(
    50,
    'A sovereign is a ruler. Regicide means killing a monarch; patricide, a father; fratricide, a sibling, especially a brother. The ending -cide points to killing.',
    form(
      'monarch : regicide',
      'father : patricide|fratricide : brother|scribe : manuscript|crown : queen|lawyer : court',
      'Name the victim first, then the act named for that victim. Fratricide to brother reverses the order.',
    ),
    form(
      'fratricide : brother',
      'regicide : king|father : patricide|forgery : author|prince : palace|portrait : painter',
      'Now the act comes first. Fratricide names the killing of a sibling and regicide the killing of a ruler.',
    ),
  ),

  skill(
    51,
    'Taciturn and reticent both suggest holding back in speech. Elated means overjoyed; despondent means deeply discouraged.',
    form(
      'vivid : drab',
      'elated : miserable|taciturn : quiet|boisterous : noisy|parched : thirsty|honest : frank',
      'Vivid colors and drab colors contrast. Elation and misery are contrasting moods. Similar meanings are a trap.',
    ),
    form(
      'despondent : hopeful',
      'reticent : talkative|vivid : bright|joyful : elated|silent : taciturn|thirsty : parched',
      'Despondent suggests little hope. A reticent speaker holds back rather than talking freely.',
    ),
  ),
  skill(
    52,
    'A caricature exaggerates features. A parody imitates for comic effect. Imbibing means drinking; assimilation is absorbing or integrating.',
    form(
      'caricature : drawing',
      'limerick : poem|parody : comedian|reader : novel|canvas : paint|drink : absorb',
      'A drawn caricature is a kind of drawing. A limerick is a kind of poem. A comedian is a person, not a category of parody.',
    ),
    form(
      'novel : literature',
      'waltz : dance|theater : musical|actor : play|picture : frame|parody : laugh',
      'A novel is a form of literature. A waltz is a form of dance. Category first would reverse the relationship.',
    ),
  ),
  skill(
    53,
    'Vindictive means wanting revenge. Magnanimity is generosity of spirit. Obstinate means stubborn. Precocious means showing a skill unusually early, not simply being intelligent.',
    form(
      'vindictive : revenge',
      'ambitious : achievement|obstinate : compromise|generous : greed|precocious : delay|vengeful : forgiveness',
      'Ask what the person seeks. A vindictive person seeks revenge; an ambitious person seeks achievement.',
    ),
    form(
      'vengeful : vengeance',
      'curious : knowledge|stubborn : surrender|magnanimous : spite|eager : boredom|precocious : infancy',
      'Vengeance is what a vengeful person wants. Knowledge is what a curious person wants.',
    ),
  ),
  skill(
    54,
    'Nascent means just emerging. Convivial means sociable. Parse means analyze in parts. An abrasive scrapes a surface and may smooth it as a result.',
    form(
      'corrosive : eat away',
      'tenacious : persist|nascent : fade|convivial : isolate|abrasive : protect|careless : inspect',
      'Something corrosive eats away material. A tenacious person persists. Name the characteristic action, not a possible end result.',
    ),
    form(
      'abrasive : scrape',
      'adhesive : stick|sociable : withdraw|fragile : withstand|persistent : quit|corrosive : preserve',
      'An abrasive substance scrapes. An adhesive substance sticks. Ask what it does directly.',
    ),
  ),
  skill(
    55,
    'A philharmonic is an orchestra. A sonata is a composition; a quartet is a group of four performers or a work for four. A misanthrope dislikes people. A codex is a bound manuscript.',
    form(
      'orchestra : symphony',
      'choir : anthem|sonata : pianist|guitar : trumpet|encyclopedia : volume|audience : seat',
      'An orchestra performs a symphony. A choir performs an anthem. A sonata does not perform a pianist.',
    ),
    form(
      'ballerina : choreography',
      'actor : script|quartet : violin|composer : sonata|reader : shelf|codex : manuscript',
      'A ballerina performs the movements in choreography. An actor performs the words in a script. A composer creates a work.',
    ),
  ),
  skill(
    56,
    'Veneration is deep respect; heresy challenges accepted doctrine. Parsimonious means stingy; thrift is careful spending. Poise is balance; disequilibrium is imbalance.',
    form(
      'poise : imbalance',
      'veneration : contempt|thrift : economy|vigilance : watchfulness|piety : devotion|stature : height',
      'Poise and imbalance contrast. Deep respect and contempt also clash. A challenge to a belief need not show disrespect.',
    ),
    form(
      'extol : denounce',
      'praise : condemn|writhe : twist|vow : pledge|pious : devout|vigilant : alert',
      'To extol is to praise highly; to denounce is to condemn. Writhe means twist in discomfort, and a vow is a pledge.',
    ),
  ),
  skill(
    57,
    'Atheism concerns belief in gods; one kind of nihilism denies inherent meaning. Neither implies the other. A sycophant flatters for gain. A rube is an unsophisticated person; gullibility is being easily fooled.',
    form(
      'vacillation : resolve',
      'indecision : determination|tumult : uproar|anarchy : disorder|collaborator : partner|flattery : praise',
      'Vacillation means wavering; resolve means firmness. Indecision contrasts with determination in the same way.',
    ),
    form(
      'tumult : commotion',
      'anarchy : lawlessness|gullibility : skepticism|sycophant : honesty|resolution : doubt|penultimate : last',
      'Tumult is noisy commotion. Anarchy can mean lawlessness. Penultimate means next to last; an antecedent is something earlier.',
    ),
  ),
  skill(
    58,
    'Mysophobia is fear of dirt or contamination. Pyrophobia concerns fire; arachnophobia, spiders; anthropophobia, people; bibliophobia, books; atychiphobia, failure.',
    form(
      'mysophobia : dirt',
      'arachnophobia : spiders|failure : atychiphobia|bibliophobia : religion|pyrophobia : water|crowds : people',
      'Name the fear first and its object second. Arachnids include spiders. Failure before its phobia is backward.',
    ),
    form(
      'fire : pyrophobia',
      'books : bibliophobia|anthropophobia : people|dirt : arachnophobia|atychiphobia : failure|spiders : mysophobia',
      'Now start with the object. Pyro points to fire; biblio points to books.',
    ),
  ),
  skill(
    59,
    'An unkindness is a traditional name for a group of ravens. A tower is a group of giraffes and a skulk is a group of foxes.',
    form(
      'unkindness : ravens',
      'pride : lions|foxes : skulk|bird : grackle|raven : crow|nest : eggs',
      'Start with a collective noun and then name its members. Pride names a group of lions, not a type of lion.',
    ),
    form(
      'giraffes : tower',
      'foxes : skulk|flock : geese|sparrows : birds|hive : bees|whales : ocean',
      'The animals come first this time. A group of giraffes can be called a tower; a group of foxes, a skulk.',
    ),
  ),
  skill(
    60,
    'Fraught with means full of, often something unpleasant. Peril is danger. Endeavor means try; munificence is generosity. Benign means harmless. Feign means pretend; plagiarism is passing off another’s work. Gargantuan means huge; minutiae are tiny details.',
    form(
      'fraught : danger',
      'exuberant : enthusiasm|benign : harm|thrifty : waste|gargantuan : smallness|honest : deceit',
      'A fraught situation is full of tension or danger. An exuberant person is bursting with enthusiasm.',
    ),
    form(
      'perilous : risk',
      'munificent : generosity|enthusiastic : apathy|harmless : danger|sincere : pretense|careful : waste',
      'A perilous route is marked by risk. A munificent gift is marked by great generosity.',
    ),
  ),
]
