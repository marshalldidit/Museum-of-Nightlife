/**
 * The museum's exhibits, in walking order (first = nearest the entrance).
 *
 * To add a club: add an object to this list. Wall side, position and the
 * "Exhibit A/B/C…" label are assigned automatically (see layout.js), so you
 * never have to touch the navigation or audio code.
 *
 * Fields
 * ------
 * id              unique, lowercase, used for file names
 * venueName       display name
 * decade          "1970s" etc. — the first club of each decade gets a wall marker
 * years           years of operation, as displayed
 * address, neighborhood, borough
 * genre           musical genre shown on labels
 * description     optional exhibit text ('' hides it)
 *
 * artifact        the poster on the wall
 *   imageUrl        path to the image (2:3 portrait, e.g. 1200 × 1800 px)
 *   altText         describes the image for screen readers
 *   credit          who made it
 *   isPlaceholder   true shows a "placeholder" badge
 *
 * audio           the club's song
 *   title, artist   the song you've chosen (shown in the detail view)
 *   audioUrl        the file that actually plays
 *   isPlaceholder   true while audioUrl points at a generated placeholder loop
 *   defaultGain     0–1 loudness trim for this track
 *   loop            optional; songs loop unless this is set to false
 *
 * guestList       [{ category, names: [...] }] — category may be null
 * photographs     [{ url, caption, year, credit }] — real photos of the club
 * sources         [{ title, url }] — where the facts came from
 * look            colours and frame for this exhibit in 3D
 */

const PLACEHOLDER_POSTER_CREDIT = 'Placeholder poster made for this prototype. Final artwork coming soon.';
const PLACEHOLDER_AUDIO_NOTE = 'A generated placeholder loop is playing until the track is added.';

export const exhibits = [
  {
    id: 'studio-54',
    venueName: 'Studio 54',
    decade: '1970s',
    years: '1977–1980',
    address: '254 W 54th St',
    neighborhood: 'Midtown',
    borough: 'Manhattan',
    genre: 'Disco',
    description: `Steve Rubell and Ian Schrager opened Studio 54 in April 1977 inside a former opera house that CBS had used as a television studio. It became the most famous nightclub in the world almost overnight. The real show started at the velvet rope, where Rubell decided who got in, mixing celebrities, socialites, drag queens and kids from the boroughs into one crowd. Inside, disco played under theatrical lighting and a moon with a cocaine spoon that descended over the dance floor. The original era ended in 1980, when the owners were convicted of tax evasion and threw one last party before going to prison.`,
    artifact: {
      imageUrl: 'assets/images/posters/studio-54.png',
      altText: 'Poster for Studio 54: bold text on black.',
      credit: 'James Marshall',
      isPlaceholder: false,
    },
    audio: {
      title: 'Boogie Wonderland',
      artist: 'Earth, Wind & Fire with The Emotions',
      audioUrl: 'assets/audio/placeholders/studio-54.mp3',
      isPlaceholder: false,
      defaultGain: 0.75,
    },
    guestList: [
      {
        category: 'Music',
        names: [
          'Diana Ross',
          'Michael Jackson',
          'Cher',
          'Elton John',
          'Mick Jagger',
          'Debbie Harry',
          'Grace Jones',
          'Donna Summer',
          'Stevie Wonder',
          'Freddie Mercury',
          'David Bowie',
          'Liza Minnelli',
          'Mikhail Baryshnikov',
        ],
      },
      {
        category: 'Art, Fashion & Film',
        names: [
          'Andy Warhol',
          'Halston',
          'Calvin Klein',
          'Diane von Fürstenberg',
          'Brooke Shields',
          'Elizabeth Taylor',
          'Bianca Jagger',
          'Jerry Hall',
          'Truman Capote',
          'Salvador Dalí',
          'Robin Williams',
          'Jackie Kennedy Onassis',
        ],
      },
    ],
    photographs: [
      {url: 'assets/images/photos/studio-54/studio-54-1.png'},
      {url: 'assets/images/photos/studio-54/studio-54-2.png'},
      {url: 'assets/images/photos/studio-54/studio-54-3.png'},
      {url: 'assets/images/photos/studio-54/studio-54-4.png'},
      {url: 'assets/images/photos/studio-54/studio-54-5.png'},
      {url: 'assets/images/photos/studio-54/studio-54-6.png'},
      {url: 'assets/images/photos/studio-54/studio-54-7.png'},
    ],
    sources: [],
    look: {
      spotColor: '#FCE50C',
      spotIntensity: 60,
      washColor: '#ffb347',
      washIntensity: 6,
      frame: { color: '#FCE50C', metalness: 0.95, roughness: 0.28 },
    },
  },

  {
    id: 'limelight',
    venueName: 'Limelight',
    decade: '1980s',
    years: '1983–2001',
    address: '656 6th Ave',
    neighborhood: 'Flatiron District',
    borough: 'Manhattan',
    genre: 'Rave / Dance',
    description: `Peter Gatien opened Limelight in 1983 in the Church of the Holy Communion, a Gothic Revival Episcopal church from the 1840s. Dancing under stained glass and stone arches gave the club an atmosphere no other venue could copy. In the 1990s it became home base for the Club Kids, a flamboyant crowd whose costumes and outrageous parties defined downtown nightlife. Its rave and dance nights drew thousands, but drug raids and legal trouble led to repeated closures. The building later housed other clubs, then a shopping arcade and a gym. The church walls still stand on Sixth Avenue.`,
    artifact: {
      imageUrl: 'assets/images/posters/limelight.png',
      altText: 'Poster for Limelight: a gothic arched church door with coloured black ornamentation.',
      credit: 'James Marshall',
      isPlaceholder: false,
    },
    audio: {
      title: 'Rhythm Is a Dancer',
      artist: 'SNAP!',
      audioUrl: 'assets/audio/placeholders/limelight.mp3',
      isPlaceholder: false,
      defaultGain: 0.7,
    },
    guestList: [
      {
        category: 'Music',
        names: [
          'Madonna',
          'Boy George',
          'Cyndi Lauper',
          'Tupac Shakur',
          'Run-DMC',
          "Guns N' Roses",
          'Billy Idol',
          'Roger Waters',
          'Jimmy Page',
          'Ozzy Osbourne',
        ],
      },
      {
        category: 'Art, Fashion & Film',
        names: [
          'Andy Warhol',
          'Grace Jones',
          'Johnny Depp',
          'Brad Pitt',
          'Drew Barrymore',
          'Susan Sarandon',
          'Mickey Rourke',
          'Matthew Broderick',
          'Donatella Versace',
          'William S. Burroughs',
        ],
      },
    ],
    photographs: [
      {url: 'assets/images/photos/limelight/limelight-1.png'},
      {url: 'assets/images/photos/limelight/limelight-2.png'},
      {url: 'assets/images/photos/limelight/limelight-3.png'},
      {url: 'assets/images/photos/limelight/limelight-4.png'},
      {url: 'assets/images/photos/limelight/limelight-5.png'},
      {url: 'assets/images/photos/limelight/limelight-6.png'},
      {url: 'assets/images/photos/limelight/limelight-7.png'},
      {url: 'assets/images/photos/limelight/limelight-8.png'},
    ],
    sources: [],
    look: {
      spotColor: '#c9b8ff',
      spotIntensity: 55,
      washColor: '#e32227',
      washIntensity: 7,
      frame: { color: '#e32227', metalness: 0.7, roughness: 0.55 },
      ornament: 'gothic-arch',
    },
  },

  {
    id: 'danceteria',
    venueName: 'Danceteria',
    decade: '1980s',
    years: '1980–1986',
    address: '30 W 21st St',
    neighborhood: 'Flatiron District',
    borough: 'Manhattan',
    genre: 'New Wave',
    description: `Danceteria was a nightclub stacked like a building of ideas. Each floor had its own scene: new wave and post-punk on one, a video lounge on another, live bands, art and a rooftop. After its first location was shut down, it reopened in 1982 on West 21st Street and became a creative hub of the downtown scene. Madonna performed some of her earliest shows here, and a club DJ helped get her first single played. Its staff reportedly included future stars like LL Cool J and artist Keith Haring. Danceteria closed in 1986.`,
    artifact: {
      imageUrl: 'assets/images/posters/danceteria.png',
      altText: 'Poster for Danceteria: Vintage diner waitress on black.',
      credit: 'James Marshall',
      isPlaceholder: false,
    },
    audio: {
      title: 'Just Can’t Get Enough',
      artist: 'Depeche Mode',
      audioUrl: 'assets/audio/placeholders/danceteria.mp3',
      isPlaceholder: false,
      defaultGain: 0.85,
    },
    guestList: [
      {
        category: 'Music',
        names: [
          'Madonna',
          'Beastie Boys',
          'Run-DMC',
          'LL Cool J',
          'Sade',
          'New Order',
          'Duran Duran',
          'Billy Idol',
          'Cyndi Lauper',
          'R.E.M.',
          'The Smiths',
          'Depeche Mode',
          'Sonic Youth',
        ],
      },
      {
        category: 'Art, Fashion & Film',
        names: [
          'Jean-Michel Basquiat',
          'Keith Haring',
          'Andy Warhol',
          'RuPaul',
          'Debi Mazar',
          'Dianne Brill',
          'Cookie Mueller',
          'Vivienne Westwood',
          'Jim Jarmusch',
        ],
      },
    ],
    photographs: [
      {url: 'assets/images/photos/danceteria/danceteria-1.png'},
      {url: 'assets/images/photos/danceteria/danceteria-2.png'},
      {url: 'assets/images/photos/danceteria/danceteria-3.png'},
      {url: 'assets/images/photos/danceteria/danceteria-4.png'},
      {url: 'assets/images/photos/danceteria/danceteria-5.png'},
      {url: 'assets/images/photos/danceteria/danceteria-6.png'},
      {url: 'assets/images/photos/danceteria/danceteria-7.png'},
      {url: 'assets/images/photos/danceteria/danceteria-8.png'},
      {url: 'assets/images/photos/danceteria/danceteria-9.png'},
    ],
    sources: [],
    look: {
      spotColor: '#fff0f8',
      spotIntensity: 55,
      washColor: '#a93b68',
      washIntensity: 7,
      frame: { color: '#a93b68', metalness: 0.3, roughness: 0.35 },
    },
  },

  {
    id: 'tunnel',
    venueName: 'Tunnel',
    decade: '1990s',
    years: '1986–2001',
    address: '220 12th Ave',
    neighborhood: 'Chelsea',
    borough: 'Manhattan',
    genre: 'Hip-Hop',
    description: `Tunnel took its name from its space: a former rail freight terminal on Twelfth Avenue, with a main room stretching roughly a city block along old train tracks. It opened in 1986 and moved through house, techno and club-kid nights. Its biggest legacy is Sunday nights in the 1990s, when Funkmaster Flex turned the club into hip-hop's most important proving ground. A DJ playing a record at Tunnel could make it a hit, and rising artists came to perform, be seen and test new music in front of the toughest crowd in New York. Tunnel closed in 2001.`,
    artifact: {
      imageUrl: 'assets/images/posters/tunnel.png',
      altText: 'Poster for Tunnel: arch and circle shapes in conjunction on black.',
      credit: 'James Marshall',
      isPlaceholder: false,
    },
    audio: {
      title: 'It’s All About the Benjamins',
      artist: "Puff Daddy & The Family feat. The Notorious B.I.G., Lil' Kim and The LOX",
      audioUrl: 'assets/audio/placeholders/tunnel.mp3',
      isPlaceholder: false,
      defaultGain: 0.75,
    },
    guestList: [
      {
        category: 'Music',
        names: [
          'The Notorious B.I.G.',
          'Jay-Z',
          'Nas',
          'DMX',
          'Wu-Tang Clan',
          'LL Cool J',
          'Prince',
          'Ice Cube',
          'Eazy-E',
          'David Byrne',
        ],
      },
      {
        category: 'Art, Fashion & Film',
        names: [
          'Marc Jacobs',
          'Cher',
          'Linda Evangelista',
          'Helena Christensen',
          'Keith Haring',
          'Robert Mapplethorpe',
          'Kyle MacLachlan',
          'RuPaul',
          'Lady Bunny',
          'Michael Alig',
          'Vin Diesel',
        ],
      },
    ],
    photographs: [
      {url: 'assets/images/photos/tunnel/tunnel-1.png'},
      {url: 'assets/images/photos/tunnel/tunnel-2.png'},
      {url: 'assets/images/photos/tunnel/tunnel-3.png'},
      {url: 'assets/images/photos/tunnel/tunnel-4.png'},
      {url: 'assets/images/photos/tunnel/tunnel-5.png'},
      {url: 'assets/images/photos/tunnel/tunnel-6.png'},
      {url: 'assets/images/photos/tunnel/tunnel-7.png'},
      {url: 'assets/images/photos/tunnel/tunnel-8.png'},
      {url: 'assets/images/photos/tunnel/tunnel-9.png'},
      {url: 'assets/images/photos/tunnel/tunnel-10.png'},
    ],
    sources: [],
    look: {
      spotColor: '#ffe2b0',
      spotIntensity: 55,
      washColor: '#31769c',
      washIntensity: 6,
      frame: { color: '#31769c', metalness: 0.8, roughness: 0.45 },
    },
  },

  {
    id: 'vinyl',
    venueName: 'Vinyl',
    decade: '2000s',
    years: '1995–2004',
    address: '6 Hubert St',
    neighborhood: 'Tribeca',
    borough: 'Manhattan',
    genre: 'House',
    description: `Vinyl, a small club on Hubert Street in Tribeca, carried forward the soulful, spiritual tradition of the Paradise Garage. It was the birthplace of Body & Soul, the Sunday afternoon party started in 1996 by François K, Joe Claussell and Danny Krivit, where dancers of every background came for deep house, gospel-tinged vocals and Afro-Latin rhythms. Danny Tenaglia's marathon "Be Yourself" sessions also made it a pilgrimage site for house music fans. There was no alcohol, only juice and a focus on the dance floor, which is why people stayed all night.`,
    artifact: {
      imageUrl: 'assets/images/posters/vinyl.png',
      altText: 'Poster for Vinyl: wall graffiti above warehouse garage on black.',
      credit: 'James Marshall',
      isPlaceholder: false,
    },
    audio: {
      title: 'Hideaway',
      artist: 'De’Lacy',
      audioUrl: 'assets/audio/placeholders/vinyl.mp3',
      isPlaceholder: false,
      defaultGain: 0.7,
    },
    guestList: [],
    photographs: [
      {url: 'assets/images/photos/vinyl/vinyl-1.png'},
      {url: 'assets/images/photos/vinyl/vinyl-2.png'},
      {url: 'assets/images/photos/vinyl/vinyl-3.png'},
      {url: 'assets/images/photos/vinyl/vinyl-4.png'},
    ],
    sources: [],
    look: {
      spotColor: '#ffd8b0',
      spotIntensity: 55,
      washColor: '#aa975d',
      washIntensity: 6,
      frame: { color: '#aa975d', metalness: 0, roughness: 0.7 },
    },
  },

  {
    id: 'basement',
    venueName: 'Basement',
    decade: '2020s',
    years: '2019–present',
    address: '52-19 Flushing Ave',
    neighborhood: 'Maspeth',
    borough: 'Queens',
    genre: 'Techno',
    description: `Basement opened in 2019 beneath the Knockdown Center, a converted factory in Maspeth, Queens. It's a single dark, concrete room built around one idea: techno heard on a powerful sound system, with nothing to distract you from the music. Phone cameras are covered with stickers at the door, so what happens on the dance floor stays there. Long DJ sets run late into the morning, and the club has brought international techno artists to Queens while building a devoted local community. Basement shows that New York's underground spirit is still alive, just a little further from Manhattan.`,
    artifact: {
      imageUrl: 'assets/images/posters/basement.png',
      altText: 'Poster for Basement: a pathway leading down into a dark tunnel with a red light at the end.',
      credit: 'James Marshall',
      isPlaceholder: false,
    },
    audio: {
      title: 'Breath',
      artist: 'FJAAK',
      audioUrl: 'assets/audio/placeholders/basement.mp3',
      isPlaceholder: false,
      defaultGain: 0.7,
    },
    guestList: [
      {
        category: null,
        names: ['Madonna', 'Kim Petras', 'Kaytranada', 'Nicole Kidman'],
      },
    ],
    photographs: [
      {url: 'assets/images/photos/basement/basement-1.png'},
      {url: 'assets/images/photos/basement/basement-2.png'},
      {url: 'assets/images/photos/basement/basement-3.png'},
      {url: 'assets/images/photos/basement/basement-4.png'},
      {url: 'assets/images/photos/basement/basement-5.png'},
      {url: 'assets/images/photos/basement/basement-6.png'},
    ],
    sources: [],
    look: {
      spotColor: '#dfe8ff',
      spotIntensity: 55,
      washColor: '#e32227',
      washIntensity: 7,
      frame: { color: '#e32227', metalness: 0.2, roughness: 0.9 },
    },
  },
];

export { PLACEHOLDER_AUDIO_NOTE };
export const exhibitsById = new Map(exhibits.map((e) => [e.id, e]));
