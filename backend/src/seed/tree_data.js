export const HUB = {
  name: 'Emergency Help',
  body: 'Start here. Pick the kind of emergency, answer a few questions and follow the steps. For any life threatening emergency, call 911 first.'
};

export const CONTACTS = {
  emergency: { name: 'National Emergency Hotline', phone: '911', hours: 'Open 24/7', note: 'Police, fire and medical help for the whole country.' },
  red_cross: { name: 'Philippine Red Cross', phone: '143', alt_phone: '(02) 8790-2300', note: 'First aid, ambulance and disaster response.' },
  doh: { name: 'DOH Hotline', phone: '1555', note: 'Health advice and referrals to a hospital or clinic.' },
  ncmh: { name: 'NCMH Crisis Hotline', phone: '1553', alt_phone: '0917 899 8727', note: 'Free crisis support for mental health emergencies.' },
  ndrrmc: { name: 'NDRRMC Operations Center', phone: '(02) 8911-1406', alt_phone: '(02) 8912-2665', note: 'Disaster updates and response coordination.' },
  bfp: { name: 'Bureau of Fire Protection', phone: '(02) 8426-0219', alt_phone: '(02) 8426-0236', note: 'Fire stations and fire safety advice.' },
  pnp: { name: 'PNP Emergency Hotline', phone: '117', alt_phone: '(02) 8723-0401', note: 'Police help and crime reports.' },
  wcpc: { name: 'PNP Women and Children Protection Center', phone: '(02) 3410-3213', note: 'Help for abuse and violence cases.' },
  vawc: { name: 'DSWD Violence Against Women and Children Hotline', phone: '(02) 8931-8101', note: 'Local lines run from 8101 to 8107.' },
  bantay_bata: { name: 'Bantay Bata 163', phone: '163', note: 'Child protection helpline.' },
  mmda: { name: 'MMDA Hotline', phone: '136', note: 'Road incidents and traffic in Metro Manila.' },
  meralco: { name: 'Meralco Hotline', phone: '16211', note: 'Power lines, outages and electrical hazards in Meralco areas.' },
  poison: { name: 'National Poison Management and Control Center', phone: '(02) 8524-1078', note: 'Poison advice from the Philippine General Hospital.' }
};

const leaf = (label, title, lines, calls, sum) => ({ label, step: { title, lines }, calls, sum });
const ask = (label, question, answers, hint) => ({ label, question, hint, answers });

export const CATEGORIES = [
  {
    name: 'Medical Emergencies',
    tone: 'medical',
    body: 'Choking, heart problems, bleeding, burns and sudden illness.',
    situations: [
      {
        name: 'Choking',
        severity: 'critical',
        body: 'Food or an object blocks the airway.',
        question: 'Can the person cough, speak or breathe?',
        answers: [
          leaf('Yes, they can cough', 'Encourage Coughing', [
            'Stay with the person and keep calm.',
            'Encourage strong coughing.',
            'Do not slap the back or put fingers in their mouth.',
            'Call 911 if it does not clear within a minute or they get worse.'
          ], ['emergency'], 'Let them cough, stay close and call 911 if the blockage stays.'),
          ask('No, they cannot', 'Is the person an adult or child, or an infant under 1 year?', [
            leaf('Adult or child', 'Abdominal Thrusts', [
              'Shout for help and have someone call 911.',
              'Stand behind the person and wrap your arms around the waist.',
              'Make a fist above the belly button with the thumb side in.',
              'Pull sharply in and up until the object comes out.',
              'If they pass out, lower them to the ground and start CPR.'
            ], ['emergency', 'red_cross'], 'Give abdominal thrusts, call 911 and start CPR if they pass out.'),
            leaf('Infant under 1', 'Back Blows and Chest Thrusts', [
              'Call 911 or have someone call.',
              'Hold the infant face down along your forearm, head lower than the body.',
              'Give 5 firm back blows between the shoulder blades.',
              'Turn the infant face up and give 5 chest thrusts with two fingers.',
              'Repeat until the object comes out, then start infant CPR if the baby stops responding.'
            ], ['emergency'], 'Alternate 5 back blows and 5 chest thrusts and call 911.')
          ])
        ]
      },
      {
        name: 'Unresponsive Person',
        severity: 'critical',
        body: 'Someone collapses and does not wake up.',
        question: 'Is the person breathing normally?',
        answers: [
          leaf('No, or only gasping', 'Start CPR', [
            'Call 911 or have someone call, and ask for an AED if one is nearby.',
            'Place the heel of your hand on the center of the chest.',
            'Push hard and fast, about 5 to 6 cm deep, 100 to 120 times a minute.',
            'Let the chest rise fully between pushes.',
            'Use the AED as soon as it arrives and follow its voice prompts.',
            'Keep going until help arrives or the person starts to breathe.'
          ], ['emergency', 'red_cross'], 'Call 911, push hard and fast on the chest and use an AED when it arrives.'),
          leaf('Yes, breathing', 'Recovery Position', [
            'Check for injuries and keep the person warm.',
            'Roll them onto their side with the top knee bent to keep the airway open.',
            'Stay and watch their breathing until help arrives.',
            'Start CPR if the breathing stops.'
          ], ['emergency'], 'Place them on their side, watch their breathing and call 911.')
        ]
      },
      {
        name: 'Severe Bleeding',
        severity: 'critical',
        body: 'Heavy bleeding from a cut or injury.',
        question: 'Is the blood soaking through cloth or spurting?',
        answers: [
          leaf('Yes', 'Stop the Bleeding', [
            'Call 911.',
            'Press firmly on the wound with a clean cloth or gauze.',
            'Do not remove soaked cloth. Add more on top.',
            'Keep pressing until help arrives.',
            'Use a tourniquet on an arm or leg only if you have been trained and pressure fails.'
          ], ['emergency', 'red_cross'], 'Press hard on the wound, keep pressing and call 911.'),
          leaf('No, it is slow', 'Clean and Cover', [
            'Wash your hands or wear gloves.',
            'Rinse the wound with clean running water.',
            'Press gently with a clean cloth until the bleeding stops.',
            'Cover with a clean bandage.',
            'See a doctor for deep cuts, animal bites or dirty wounds. A tetanus shot may be needed.'
          ], ['doh'], 'Rinse, press and cover the wound and see a doctor if it is deep or dirty.')
        ]
      },
      {
        name: 'Burns',
        severity: 'urgent',
        body: 'Burns from fire, hot liquid, steam or hot objects.',
        question: 'How serious is the burn?',
        answers: [
          leaf('Small and red, no blisters', 'Cool the Burn', [
            'Hold the burn under cool running water for 20 minutes.',
            'Take off rings and tight items before swelling starts.',
            'Cover loosely with a clean non-stick dressing.',
            'Do not use ice, toothpaste, butter or oil.'
          ], ['doh'], 'Cool with running water for 20 minutes and cover loosely.'),
          leaf('Blisters, large, or on face, hands or groin', 'Urgent Burn Care', [
            'Call 911.',
            'Cool the burn with running water while you wait.',
            'Do not pop blisters.',
            'Cover loosely with a clean cloth.',
            'Keep the person warm and watch for signs of shock.'
          ], ['emergency', 'red_cross'], 'Call 911, cool the burn and cover it loosely.')
        ]
      },
      {
        name: 'Stroke Signs',
        severity: 'critical',
        body: 'Sudden weakness, trouble speaking or a drooping face.',
        question: 'Do you see face drooping, arm weakness or slurred speech?',
        answers: [
          leaf('Yes', 'Act FAST', [
            'Face: ask them to smile. Does one side droop?',
            'Arms: ask them to raise both. Does one drift down?',
            'Speech: is it slurred or strange?',
            'Time: call 911 right away and note when the signs started.',
            'Do not give food, drink or medicine.'
          ], ['emergency'], 'Call 911 right away and tell them when the signs started.'),
          leaf('No, but they feel unwell', 'Watch and Rest', [
            'Keep the person seated and calm.',
            'Check the face, arms and speech again every few minutes.',
            'Call 911 if any sign appears or they get worse.',
            'See a doctor soon.'
          ], ['doh', 'emergency'], 'Keep watching and call 911 if any stroke sign shows up.')
        ]
      },
      {
        name: 'Seizure',
        severity: 'urgent',
        body: 'Shaking, stiffening or loss of awareness.',
        question: 'Has it lasted over 5 minutes, or is the person hurt or not waking up?',
        answers: [
          leaf('Yes', 'Call for Help', [
            'Call 911.',
            'Protect the head with something soft.',
            'Do not hold the person down or put anything in the mouth.',
            'Turn them onto their side when the shaking stops.'
          ], ['emergency', 'red_cross'], 'Call 911, protect the head and turn them on their side.'),
          leaf('No', 'Keep Them Safe', [
            'Move hard or sharp objects away.',
            'Cushion the head and time the seizure.',
            'When the shaking stops, turn them on their side.',
            'Stay until they are fully awake and calm.',
            'Tell a doctor if this is their first seizure.'
          ], ['doh'], 'Keep them safe, time it and stay until they wake up.')
        ]
      },
      {
        name: 'Heat Stroke',
        severity: 'urgent',
        body: 'Dangerous overheating during hot weather or hard work.',
        question: 'Is the person confused, not sweating or has hot dry skin?',
        answers: [
          leaf('Yes', 'Cool Fast', [
            'Call 911.',
            'Move the person to shade or a cool room.',
            'Remove extra clothing.',
            'Cool with wet cloths, a fan or cool water on the skin.',
            'Give small sips of water only if they are fully awake.'
          ], ['emergency', 'red_cross'], 'Call 911 and cool the person down right away.'),
          leaf('No', 'Rest and Rehydrate', [
            'Move to a cool place and rest.',
            'Sip water or oral rehydration solution.',
            'Loosen tight clothing.',
            'Get medical care if they do not feel better within 30 minutes.'
          ], ['doh'], 'Rest in a cool place, sip fluids and get care if it does not improve.')
        ]
      }
    ]
  },
  {
    name: 'Fire Emergencies',
    tone: 'fire',
    body: 'House fires, kitchen fires and gas leaks.',
    situations: [
      {
        name: 'House Fire',
        severity: 'critical',
        body: 'Fire or heavy smoke inside a home or building.',
        question: 'Can you get out safely?',
        answers: [
          leaf('Yes', 'Get Out and Stay Out', [
            'Shout "Fire" to warn everyone.',
            'Crawl low under the smoke.',
            'Feel doors with the back of your hand before opening them.',
            'Close doors behind you and do not use elevators.',
            'Go to your meeting point and call 911 from outside.',
            'Never go back inside.'
          ], ['emergency', 'bfp'], 'Get out low, call 911 from outside and never go back in.'),
          leaf('No, I am trapped', 'If You Are Trapped', [
            'Close the door and seal the gaps with wet cloth.',
            'Go to a window and signal for help.',
            'Call 911 and give your exact location.',
            'Stay low near fresh air.',
            'Keep your phone with you.'
          ], ['emergency', 'bfp'], 'Seal the door, signal from a window and call 911 with your location.')
        ]
      },
      {
        name: 'Kitchen Fire',
        severity: 'urgent',
        body: 'Fire in a pan, oven or appliance.',
        question: 'Is the fire small and inside a pan or pot?',
        answers: [
          leaf('Yes', 'Smother It', [
            'Turn off the heat if it is safe to reach.',
            'Slide a lid over the pan to cut off the air.',
            'Never use water on a grease fire.',
            'Leave the lid on until the pan is cool.'
          ], ['bfp'], 'Turn off the heat, cover the pan with a lid and never use water.'),
          leaf('No, it is spreading', 'Leave and Call', [
            'Get everyone out right away.',
            'Close the kitchen door behind you.',
            'Call 911 from outside.',
            'Do not try to carry the pan outside.'
          ], ['emergency', 'bfp'], 'Leave, close the door and call 911 from outside.')
        ]
      },
      {
        name: 'LPG Gas Leak',
        severity: 'critical',
        body: 'The smell of gas or a hissing tank or hose.',
        question: 'Do you smell gas or hear hissing?',
        answers: [
          leaf('Yes', 'Gas Leak Steps', [
            'Do not switch lights or appliances on or off, and do not use a phone inside.',
            'Open doors and windows.',
            'Close the tank valve if it is safe to reach.',
            'Leave the house and move away.',
            'Call 911 from outside.'
          ], ['emergency', 'bfp'], 'No sparks, ventilate, close the valve if safe and call from outside.'),
          leaf('No, but I am unsure', 'Check and Ventilate', [
            'Open doors and windows to air out the room.',
            'Check that the stove knobs and the tank valve are closed.',
            'If the smell comes back, treat it as a leak.',
            'Ask your gas dealer or a licensed technician to inspect the tank and hose.'
          ], ['bfp'], 'Ventilate, check the knobs and valve and have the setup inspected.')
        ]
      }
    ]
  },
  {
    name: 'Natural Disasters',
    tone: 'disaster',
    body: 'Earthquakes, typhoons and floods.',
    situations: [
      {
        name: 'Earthquake',
        severity: 'critical',
        body: 'Ground shaking from an earthquake.',
        question: 'Is the ground shaking right now?',
        answers: [
          leaf('Yes, it is shaking', 'Drop, Cover and Hold On', [
            'Drop to your hands and knees.',
            'Cover your head and neck under a sturdy table.',
            'Hold on until the shaking stops.',
            'Stay away from windows, shelves and heavy objects.',
            'If you are outside, move to an open area away from buildings, poles and wires.',
            'Do not run outside or use elevators.'
          ], ['ndrrmc', 'emergency'], 'Drop, cover and hold on until the shaking stops.'),
          ask('No, it just stopped', 'Are you near the coast?', [
            leaf('Yes, near the coast', 'Move to High Ground', [
              'A strong earthquake near the coast can cause a tsunami.',
              'Move to high ground or far inland right away.',
              'Do not wait for an official warning.',
              'Follow marked evacuation routes and stay away from the shore.'
            ], ['ndrrmc', 'emergency'], 'Move to high ground at once. Do not wait for a warning.'),
            leaf('No, inland', 'After the Shaking', [
              'Expect aftershocks. Drop, cover and hold on again.',
              'Check yourself and others for injuries.',
              'Leave damaged buildings.',
              'If you smell gas, open windows and leave. Switch off power and gas only if it is safe.',
              'Send text messages instead of calling to keep the lines free.'
            ], ['ndrrmc', 'red_cross'], 'Expect aftershocks, check for injuries and leave damaged buildings.')
          ])
        ]
      },
      {
        name: 'Typhoon',
        severity: 'urgent',
        body: 'Strong winds and heavy rain.',
        question: 'Is there a typhoon warning for your area?',
        answers: [
          ask('Yes', 'Is your home in a flood, coastal or landslide prone area?', [
            leaf('Yes', 'Evacuate Early', [
              'Follow the evacuation order of your barangay or LGU.',
              'Bring a go bag: water, food, medicine, flashlight, power bank and IDs.',
              'Switch off the main power and gas before you leave.',
              'Tell a relative where you are going.'
            ], ['ndrrmc', 'red_cross'], 'Leave early with your go bag when your barangay says so.'),
            leaf('No', 'Prepare to Stay', [
              'Charge phones and power banks.',
              'Store drinking water and food for at least 3 days.',
              'Secure loose objects and stay away from windows.',
              'Keep a battery radio for updates.'
            ], ['ndrrmc'], 'Stock water and food, charge your devices and stay indoors.')
          ]),
          leaf('No warning yet', 'Stay Informed', [
            'Check weather updates from PAGASA and your LGU.',
            'Prepare a go bag.',
            'Know your evacuation center and route.',
            'Save the hotlines in your phone.'
          ], ['ndrrmc'], 'Follow official updates and keep your go bag ready.')
        ]
      },
      {
        name: 'Flood',
        severity: 'critical',
        body: 'Rising water in the street or inside a home.',
        question: 'Is the water rising around or inside your home?',
        answers: [
          leaf('Yes', 'Move Up and Out', [
            'Move to the highest floor or an evacuation center.',
            'Switch off the main power only if you can reach it while dry.',
            'Do not walk or drive through floodwater.',
            'Call 911 if you are trapped.',
            'After the flood, see a doctor if you have wounds or fever. Floodwater can carry leptospirosis.'
          ], ['emergency', 'ndrrmc'], 'Go up or out early, avoid floodwater and call 911 if trapped.'),
          leaf('Not yet', 'Be Ready', [
            'Move valuables and electronics to high places.',
            'Prepare your go bag.',
            'Know the evacuation route and center.',
            'Keep phones charged.'
          ], ['ndrrmc'], 'Raise valuables, pack your go bag and know your route.')
        ]
      }
    ]
  },
  {
    name: 'Personal Safety',
    tone: 'safety',
    body: 'Threats, theft, abuse and mental health crises.',
    situations: [
      {
        name: 'Being Followed',
        severity: 'urgent',
        body: 'Someone is following you or making you feel unsafe.',
        question: 'Are you in a busy, well lit place?',
        answers: [
          leaf('Yes', 'Stay in the Open', [
            'Stay where there are people and light.',
            'Go into a store, mall or guard post.',
            'Tell the staff that you feel unsafe.',
            'Call 911 or someone you trust and share your live location.'
          ], ['emergency', 'pnp'], 'Stay with people, tell staff and call 911.'),
          leaf('No', 'Get to Safety', [
            'Walk toward a lit, busy place or a house with people.',
            'Call 911 and stay on the line.',
            'Do not go home if the person is still following you.',
            'Make noise to attract attention if you feel in danger.'
          ], ['emergency', 'pnp'], 'Head to a busy place, call 911 and do not go home.')
        ]
      },
      {
        name: 'Theft or Robbery',
        severity: 'urgent',
        body: 'Someone takes your belongings or threatens you for them.',
        question: 'Is the person still threatening you?',
        answers: [
          leaf('Yes', 'Stay Safe First', [
            'Do not resist or chase.',
            'Hand over valuables if they are demanded.',
            'Remember details, but do not follow the person.',
            'Move to safety and call 911.'
          ], ['emergency', 'pnp'], 'Your safety comes first. Do not resist, then call 911.'),
          leaf('No, it is over', 'Report It', [
            'Move to a safe place.',
            'Call 911 or go to the nearest police station.',
            'Write down the time, place and what the person looked like.',
            'Block lost cards and SIMs with your bank and network.',
            'Keep your report number.'
          ], ['pnp'], 'Report it to the police and block your cards and SIMs.')
        ]
      },
      {
        name: 'Abuse or Violence at Home',
        severity: 'critical',
        body: 'Someone is hurting or threatening you or another person at home.',
        question: 'Is anyone in immediate danger?',
        answers: [
          leaf('Yes', 'Get Away and Call', [
            'Call 911.',
            'Leave if you can do it safely.',
            'Go to a neighbor, relative or the barangay hall.',
            'Keep your phone with you.'
          ], ['emergency', 'wcpc'], 'Call 911 and get to a safe place.'),
          leaf('No, but it keeps happening', 'Find Support', [
            'Talk to someone you trust.',
            'Contact the barangay VAWC desk or the police women and children desk.',
            'Keep a record of dates, photos and messages.',
            'Make a safety plan and keep a bag with IDs and money ready.'
          ], ['vawc', 'wcpc', 'bantay_bata'], 'Reach out for support, keep records and plan a safe exit.')
        ]
      },
      {
        name: 'Mental Health Crisis',
        severity: 'critical',
        body: 'Someone is in deep distress or thinking about self-harm.',
        question: 'Is the person thinking about harming themselves right now?',
        answers: [
          leaf('Yes', 'Stay and Call', [
            'Stay with the person. Do not leave them alone.',
            'Stay calm and listen without judging.',
            'Remove anything they could use to hurt themselves if it is safe to do so.',
            'Call 911 or the NCMH crisis hotline.',
            'Take them to the nearest emergency room.'
          ], ['emergency', 'ncmh'], 'Stay with them, listen and call 911 or the NCMH hotline.'),
          leaf('No, but they are struggling', 'Offer Support', [
            'Listen without judging.',
            'Ask how they feel and what they need.',
            'Encourage them to talk to a professional.',
            'Share the NCMH hotline and check in again later.'
          ], ['ncmh'], 'Listen, encourage professional help and share the hotline.')
        ]
      }
    ]
  },
  {
    name: 'Road and Transport',
    tone: 'road',
    body: 'Crashes and breakdowns on the road.',
    situations: [
      {
        name: 'Road Accident',
        severity: 'critical',
        body: 'A crash involving a vehicle, motorcycle or pedestrian.',
        question: 'Is anyone injured?',
        answers: [
          ask('Yes', 'Is the injured person awake and responding?', [
            leaf('Yes, responding', 'Keep Them Still', [
              'Turn on hazard lights and set up a warning sign if you can.',
              'Call 911.',
              'Do not move the person unless there is fire or danger.',
              'Stop any bleeding with firm pressure.',
              'Keep them warm and talking until help comes.'
            ], ['emergency', 'mmda', 'red_cross'], 'Call 911, do not move them and stop any bleeding.'),
            leaf('No, not responding', 'Check Breathing', [
              'Call 911.',
              'Check if the person is breathing normally.',
              'Start CPR if they are not breathing.',
              'Keep the neck and head still.'
            ], ['emergency', 'red_cross'], 'Call 911, check breathing and start CPR if needed.')
          ]),
          leaf('No', 'Make the Scene Safe', [
            'Turn on hazard lights.',
            'Move vehicles out of traffic if it is safe.',
            'Exchange names, contact details and plate numbers.',
            'Take photos of the scene and the damage.',
            'Report to the police or traffic enforcers.'
          ], ['mmda', 'pnp'], 'Make the scene safe, exchange details and report it.')
        ]
      },
      {
        name: 'Breakdown on the Highway',
        severity: 'minor',
        body: 'The vehicle stops working on a busy road.',
        question: 'Can you move the vehicle off the road?',
        answers: [
          leaf('Yes', 'Pull Over Safely', [
            'Signal and move to the shoulder or a safe spot.',
            'Turn on hazard lights.',
            'Place a warning device behind the vehicle.',
            'Call roadside help or a trusted mechanic.'
          ], ['mmda'], 'Pull over, turn on hazard lights and call for roadside help.'),
          leaf('No', 'Get Out and Away', [
            'Turn on hazard lights.',
            'Get everyone out on the side away from traffic.',
            'Stand behind a barrier or far from the road.',
            'Call 911 or roadside help and place a warning device.'
          ], ['emergency', 'mmda'], 'Get everyone away from traffic and call for help.')
        ]
      }
    ]
  },
  {
    name: 'Home Hazards',
    tone: 'home',
    body: 'Electric shock, poisoning and animal bites.',
    situations: [
      {
        name: 'Electric Shock',
        severity: 'critical',
        body: 'Someone gets a shock from wiring or an appliance.',
        question: 'Is the person still touching the power source?',
        answers: [
          leaf('Yes', 'Cut the Power', [
            'Do not touch the person.',
            'Switch off the power at the main breaker or unplug if it is safe.',
            'If you cannot, push the source away with a dry wooden or plastic object.',
            'Call 911.'
          ], ['emergency', 'meralco'], 'Cut the power first, do not touch the person and call 911.'),
          leaf('No', 'Check and Treat', [
            'Call 911 for any serious shock.',
            'Check breathing and start CPR if needed.',
            'Cover burns with a clean cloth.',
            'Keep the person still and warm.'
          ], ['emergency'], 'Call 911, check breathing and cover any burns.')
        ]
      },
      {
        name: 'Poisoning or Overdose',
        severity: 'critical',
        body: 'Someone swallows or breathes in something harmful.',
        question: 'Is the person awake and breathing?',
        answers: [
          leaf('Yes', 'Call Poison Control', [
            'Keep the container or label and bring it with you.',
            'Do not make the person vomit.',
            'Call poison control or 911.',
            'Tell them what was taken, how much and when.'
          ], ['poison', 'emergency'], 'Keep the label, do not induce vomiting and call poison control.'),
          leaf('No', 'Emergency Care', [
            'Call 911.',
            'Check breathing and start CPR if not breathing normally.',
            'If they are breathing but not awake, turn them on their side.',
            'Keep the container to show the responders.'
          ], ['emergency', 'poison'], 'Call 911 and give CPR if they are not breathing.')
        ]
      },
      {
        name: 'Snake or Animal Bite',
        severity: 'urgent',
        body: 'A bite from a snake, dog, cat or other animal.',
        question: 'Is it a snake bite?',
        answers: [
          leaf('Yes', 'Snake Bite Care', [
            'Keep the person calm and still.',
            'Keep the bitten limb still, at about heart level.',
            'Take off rings and tight items.',
            'Do not cut the bite, suck the venom or use a tourniquet.',
            'Go to a hospital right away or call 911.'
          ], ['emergency', 'doh'], 'Keep them still and calm and get to a hospital right away.'),
          leaf('No, a dog or cat', 'Animal Bite Care', [
            'Wash the wound with soap and running water for 10 to 15 minutes.',
            'Apply antiseptic and cover the wound.',
            'Go to an animal bite center or hospital soon for rabies shots.',
            'Do not wait for symptoms to appear.'
          ], ['doh'], 'Wash the bite for 10 to 15 minutes and get rabies shots soon.')
        ]
      }
    ]
  }
];
