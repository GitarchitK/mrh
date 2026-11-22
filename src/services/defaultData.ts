import { BusinessSettings, ServiceItem, AccessoryItem, InventoryProduct, SerializedUnit } from '../types';

export const DEFAULT_BUSINESS_SETTINGS: BusinessSettings = {
  businessName: 'Mobile Repairing House',
  ownerContactName: 'Debasish',
  phone: '+91 97327 89938',
  whatsapp: '+91 97327 89938',
  fullAddress: 'Bhajan Complex, 139, Barrackpore Trunk Road, Dunlop, Saket Nagar, Bonhooghly, Baranagar, Kolkata, West Bengal 700108, India',
  plusCode: 'M92H+Q4, Kolkata, West Bengal',
  googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=M92H%2BQ4%20Kolkata%2C%20West%20Bengal',
  openingHours: 'Contact Debasish for current daily shop hours and visit timing',
  noticeBarText: 'Expert Android & iPhone Repairs at Bhajan Complex, Dunlop, Kolkata. Call or WhatsApp for diagnostic enquiries.',
  noticeBarActive: true,
  serviceCategories: [
    'Display Replacement',
    'Battery Replacement',
    'Charging Port Repair',
    'Motherboard Diagnostics',
    'Camera Repair',
    'Audio & Mic Repair',
    'Connectivity & Network',
    'Software Issues',
    'Back Glass Repair',
    'Water Damage Assessment',
  ],
  supportedBrands: {
    android: ['Samsung', 'Xiaomi / Redmi / POCO', 'Vivo', 'Oppo', 'Realme', 'OnePlus', 'Motorola', 'Google Pixel', 'Nothing', 'Infinix', 'Tecno'],
    iphone: ['iPhone 15 Series', 'iPhone 14 Series', 'iPhone 13 Series', 'iPhone 12 Series', 'iPhone 11 Series', 'iPhone XR / XS / X', 'iPhone SE (2nd/3rd Gen)', 'iPhone 8 / 7'],
  },
  termsAndConditions: '1. Diagnostic assessment is required before confirming final repair costs.\n2. Repair work will only commence after customer approval of the provided estimate.\n3. Devices left unclaimed for more than 60 days following completion notification may be subject to storage handling policies.\n4. Replaced parts can be returned to customer upon request during collection.',
  warrantyPolicyDefault: 'Warranty is provided on specific eligible repairs and parts as noted on your invoice. Physical damage, liquid contact after service, and unauthorized tampering void any repair warranty.',
  taxRatePercent: 0,
  taxEnabled: false,
  currencySymbol: '₹',
};

export const INITIAL_SERVICES: ServiceItem[] = [
  {
    id: 'display-replacement',
    slug: 'display-touchscreen-replacement',
    title: 'Display and Touchscreen Replacement',
    category: 'Hardware Replacement',
    iconName: 'Smartphone',
    shortDescription: 'Replacement for cracked screens, unresponsive touch, black screens, or display flicker on Android phones and iPhones.',
    fullDescription: 'Accidental drops frequently cause cracked glass, broken digitizers, or damaged OLED/LCD panels. At Mobile Repairing House in Dunlop, we perform careful disassembly, remove broken panels, test replacement screens thoroughly for touch responsiveness and color fidelity, and seal your device securely.',
    symptoms: [
      'Cracked or shattered outer glass',
      'Unresponsive or erratic touch response (ghost touch)',
      'Black screen while phone still vibrates or rings',
      'Vertical or horizontal colored lines across the screen',
      'Ink spots or black bleeding patches on display',
    ],
    diagnosticConsiderations: [
      'Inspection of internal frame alignment to ensure flush screen seating',
      'Verification of display connector integrity on the motherboard',
      'Testing touch accuracy across all screen zones before final sealing',
    ],
    supportedDevices: ['Android Smartphones (Samsung, Redmi, Vivo, Oppo, Realme, OnePlus, etc.)', 'Supported iPhone Models'],
    assessmentProcess: [
      'Physical inspection of glass, frame, and display panel',
      'Testing whether the touch controller or internal board has sustained impact damage',
      'Presentation of available replacement display options and estimate for customer approval',
      'Precision installation and multi-point post-repair testing',
    ],
    estimateApprovalExplanation: 'Screen replacement pricing varies depending on device brand, model, and display technology (OLED, AMOLED, or LCD). We provide a clear estimate upfront before starting repair work.',
    faqs: [
      {
        question: 'Will my phone data be erased during a screen replacement?',
        answer: 'Screen replacement does not affect your internal storage. However, we always recommend regular device backups as best practice.',
      },
      {
        question: 'How long does a screen replacement take?',
        answer: 'Turnaround depends on model part availability. Common models are often completed within the same day once parts are verified.',
      },
    ],
    enabled: true,
    order: 1,
  },
  {
    id: 'battery-replacement',
    slug: 'battery-replacement',
    title: 'Battery Replacement',
    category: 'Power & Battery',
    iconName: 'BatteryCharging',
    shortDescription: 'Restore battery life and device reliability for phones suffering from rapid drain, overheating, or sudden shutdowns.',
    fullDescription: 'Lithium-ion smartphone batteries naturally degrade over cycles of use. If your phone discharges rapidly, shuts down unexpectedly under load, or exhibits signs of swelling, our shop provides professional battery testing and safe replacement.',
    symptoms: [
      'Battery percentage drops rapidly within a few hours of light use',
      'Phone powers off suddenly while showing 20% to 30% battery remaining',
      'Device back panel is lifting or bulging due to swollen battery',
      'Phone operates only when connected to the wall charger',
      'Excessive heat generated during standard daily usage',
    ],
    diagnosticConsiderations: [
      'Check for dangerous battery swelling requiring immediate careful handling',
      'Assess charging circuit and current draw to differentiate motherboard leakage from battery degradation',
      'Test battery health metrics and charging cycles',
    ],
    supportedDevices: ['Android Phones', 'Supported iPhone Models'],
    assessmentProcess: [
      'Visual inspection of battery physical condition',
      'Testing charge intake current with a digital USB multimeter',
      'Providing battery replacement estimate for customer approval',
      'Safe extraction using proper adhesive pull techniques and installing fresh battery',
    ],
    estimateApprovalExplanation: 'We discuss the battery replacement cost before installation. Work begins only once you approve the estimate.',
    faqs: [
      {
        question: 'Is a swollen battery dangerous?',
        answer: 'Yes. Swollen batteries pose a puncture and thermal runaway risk. Do not press hard on the screen or back glass, and bring the phone in for inspection promptly.',
      },
    ],
    enabled: true,
    order: 2,
  },
  {
    id: 'charging-port-repair',
    slug: 'charging-port-repair',
    title: 'Charging-Port Repair & Replacement',
    category: 'Connectors & Power',
    iconName: 'Zap',
    shortDescription: 'Fix loose charging cables, slow charging, or failure to charge on USB-C, Lightning, and Micro-USB ports.',
    fullDescription: 'Daily plugging, pocket lint, and physical strain can loosen or damage the charging connector. We diagnose whether the issue stems from accumulated debris, damaged pins, sub-board failure, or the main power IC.',
    symptoms: [
      'Cable must be held at an angle to charge',
      'Phone does not recognize charging cable or connects and disconnects repeatedly',
      'Extremely slow charging despite using a functioning charger',
      'Moisture or debris warning displayed by the operating system',
      'Burn mark or physical wobble inside the charging port',
    ],
    diagnosticConsiderations: [
      'Microscopic inspection of connector pins for corrosion, lint, or bent contacts',
      'Sub-board ribbon cable continuity check',
      'Testing VBUS line voltage to rule out power management IC issues',
    ],
    supportedDevices: ['USB Type-C Phones', 'iPhone Lightning Models', 'Micro-USB Devices'],
    assessmentProcess: [
      'Port examination under magnification',
      'Safe lint removal if clogged, or sub-board replacement assessment',
      'Estimate shared with customer before replacing connector or sub-board',
      'Full post-repair fast charge and OTG data connectivity test',
    ],
    estimateApprovalExplanation: 'Simple port cleaning involves minimal labour; connector or sub-board replacement cost is estimated and agreed upon in advance.',
    faqs: [
      {
        question: 'Can you fix the port without changing the entire motherboard?',
        answer: 'Yes, in the vast majority of cases, the charging port is on a modular sub-board or can be individually desoldered and replaced.',
      },
    ],
    enabled: true,
    order: 3,
  },
  {
    id: 'motherboard-diagnostics',
    slug: 'motherboard-diagnostics-repair',
    title: 'Motherboard Diagnostics and Repair',
    category: 'Component Level',
    iconName: 'Cpu',
    shortDescription: 'Advanced board-level diagnostics for dead phones, short circuits, restart loops, and power IC issues.',
    fullDescription: 'When a smartphone will not power on, is stuck in a boot loop, or experiences component failure after impact or thermal stress, board-level diagnosis is required. We isolate short circuits, test power lines, and inspect surface-mount components.',
    symptoms: [
      'Device completely dead with zero power consumption on USB ammeter',
      'Phone stuck continuously on boot logo (restart loop)',
      'Device heats up intensely in a specific spot while powered off',
      'Wi-Fi, Bluetooth, or baseband suddenly greyed out in settings',
      'Phone shut down and refused to turn back on following a drop or charge surge',
    ],
    diagnosticConsiderations: [
      'DC power supply current draw analysis (leakage, short, or open circuit)',
      'Thermal analysis to locate shorted capacitors or hot power management ICs',
      'Diode mode multimeter measurements on primary power rails (VPH_PWR, VDD_MAIN)',
    ],
    supportedDevices: ['Android Phones', 'iPhones'],
    assessmentProcess: [
      'Initial bench diagnostic on DC regulated power supply',
      'Customer informed of diagnostic findings and feasible repair pathways',
      'Detailed estimate provided before attempting micro-soldering or chip rework',
      'Functional validation across cellular, Wi-Fi, audio, and sensors',
    ],
    estimateApprovalExplanation: 'Complex board-level repairs require diagnostic bench time. We provide an assessment and quote before undertaking micro-soldering.',
    faqs: [
      {
        question: 'Can all dead phones be repaired?',
        answer: 'Not every board is salvageable, especially if CPU or internal multi-layer PCB traces are fractured. We provide an honest assessment.',
      },
    ],
    enabled: true,
    order: 4,
  },
  {
    id: 'camera-repair',
    slug: 'camera-repair',
    title: 'Camera Repair and Lens Replacement',
    category: 'Optics & Media',
    iconName: 'Camera',
    shortDescription: 'Fix blurry images, vibrating focus motors, cracked outer camera glass, or black camera viewfinder.',
    fullDescription: 'Whether your rear camera glass cracked from a fall, the autofocus motor vibrates violently due to motorcycle handlebar resonance, or the camera app crashes, we inspect optical modules and outer protective glass.',
    symptoms: [
      'Rear camera viewfinder shakes or buzzes rapidly when opened',
      'Camera photos appear blurry, foggy, or cannot focus at distance',
      'Cracked circular camera glass lens on back panel',
      'Black screen when switching to front or rear camera',
      'Camera app freezes or crashes upon opening',
    ],
    diagnosticConsiderations: [
      'Distinction between cracked exterior lens glass vs damaged internal optical sensor',
      'Checking Optical Image Stabilization (OIS) coil damage',
      'Testing MIPI camera bus voltages',
    ],
    supportedDevices: ['Android Phones', 'iPhones'],
    assessmentProcess: [
      'Visual check of lens elements and dust ingress',
      'Testing each optical sensor individually',
      'Customer approval on lens replacement or camera module replacement',
      'Test focus, portrait mode, and video capture',
    ],
    estimateApprovalExplanation: 'Exterior lens glass replacement is quick and economical; full camera sensor module replacement is quoted based on device part cost.',
    faqs: [
      {
        question: 'Do I need a new camera if only the outer glass is broken?',
        answer: 'If the camera still focuses and takes sharp pictures without spots, usually only the outer lens glass needs replacement.',
      },
    ],
    enabled: true,
    order: 5,
  },
  {
    id: 'speaker-mic-repair',
    slug: 'speaker-microphone-repair',
    title: 'Speaker and Microphone Repair',
    category: 'Audio & Acoustics',
    iconName: 'Volume2',
    shortDescription: 'Resolve low in-call earpiece volume, distorted loudspeaker audio, or callers unable to hear your voice.',
    fullDescription: 'Audio faults make regular phone calls frustrating. We service clogged or blown in-call earpieces, distorted bottom loudspeakers, and noise-cancelling microphone arrays.',
    symptoms: [
      'Cannot hear caller clearly through earpiece without enabling loudspeaker',
      'Loudspeaker crackles, buzzes, or produces muffled sound',
      'Callers complain they cannot hear your voice during phone calls',
      'No sound recorded in voice notes or video recordings',
    ],
    diagnosticConsiderations: [
      'Acoustic mesh acoustic cleaning vs physically punctured speaker diaphragm',
      'Secondary microphone audio routing test in voice recorder app',
      'Audio codec IC test on motherboard if all mics and speakers fail simultaneously',
    ],
    supportedDevices: ['Android Phones', 'iPhones'],
    assessmentProcess: [
      'Audio hardware loopback test',
      'Acoustic port mesh ultrasonic or precision brush cleaning',
      'Estimate provided if loudspeaker module or microphone flex requires replacement',
      'Live call audio confirmation',
    ],
    estimateApprovalExplanation: 'Mesh cleaning is economical; modular speaker/mic replacement is quoted clearly before installation.',
    faqs: [
      {
        question: 'Why is my in-call speaker volume suddenly very low?',
        answer: 'Ear wax and fine dust commonly block the micro-mesh over time. In many cases, professional cleaning restores clear volume.',
      },
    ],
    enabled: true,
    order: 6,
  },
  {
    id: 'network-connectivity',
    slug: 'network-connectivity-troubleshooting',
    title: 'Network & Connectivity Troubleshooting',
    category: 'RF & Wireless',
    iconName: 'Wifi',
    shortDescription: 'Diagnose weak Wi-Fi reception, Bluetooth dropouts, SIM card detection issues, or No Service errors.',
    fullDescription: 'If your phone constantly searches for network signal, fails to read your SIM card, or cannot connect to Wi-Fi networks, we inspect antenna flex cables, SIM slots, and RF transceiver circuits.',
    symptoms: [
      'Phone displays "No Service" or "Searching" in areas with good cellular coverage',
      'Wi-Fi button stays greyed out or disconnects when moving a few metres away',
      'SIM card not detected or shows "No SIM Card Inserted"',
      'Bluetooth disconnects constantly from headphones or car systems',
    ],
    diagnosticConsiderations: [
      'Check IMEI status (*#06#) to verify baseband processor communication',
      'Physical check of coaxial RF antenna cables and contact prongs',
      'SIM reader spring pin inspection',
    ],
    supportedDevices: ['Android Phones', 'iPhones'],
    assessmentProcess: [
      'Cellular and Wi-Fi signal strength test on test bench',
      'Hardware antenna and circuit inspection',
      'Customer estimate provided before opening or component work',
      'Testing live network registration and mobile data throughput',
    ],
    estimateApprovalExplanation: 'We assess antenna lines and hardware components and obtain your approval before proceeding.',
    faqs: [
      {
        question: 'What does "No Service" with valid SIM card mean?',
        answer: 'It can indicate antenna contact disconnection, baseband circuit failure, or carrier network issues. We test the hardware to diagnose.',
      },
    ],
    enabled: true,
    order: 7,
  },
  {
    id: 'software-troubleshooting',
    slug: 'software-troubleshooting',
    title: 'Software Troubleshooting & Flashing',
    category: 'Software & OS',
    iconName: 'Code',
    shortDescription: 'Resolve system crashes, stuck firmware updates, boot loops, and performance stuttering on Android and iOS.',
    fullDescription: 'Corrupted operating system files, failed over-the-air updates, or cache partition glitches can freeze your phone. We provide official firmware flashing, recovery, and software diagnostics.',
    symptoms: [
      'Phone stuck on Android or Apple logo during boot',
      'System UI has stopped errors repeating continuously',
      'Device boots directly into Fastboot, Recovery, or iTunes restore screen',
      'Severe storage slowdown and unresponsiveness',
    ],
    diagnosticConsiderations: [
      'Distinction between corrupted software partition vs failing eMMC / UFS flash memory chip',
      'Attempting non-destructive recovery where OS architecture allows',
    ],
    supportedDevices: ['Android Devices', 'iPhone iOS Devices'],
    assessmentProcess: [
      'Recovery environment status check',
      'Official firmware package preparation',
      'Clear discussion with customer regarding data implications',
      'System reflashing and boot stability validation',
    ],
    estimateApprovalExplanation: 'Software diagnostics and flashing are quoted clearly prior to work.',
    faqs: [
      {
        question: 'Will flashing my phone delete my personal data?',
        answer: 'Full software flashing generally formats user data. Whenever possible, we discuss data status and alternatives before proceeding.',
      },
    ],
    enabled: true,
    order: 8,
  },
  {
    id: 'back-glass-repair',
    slug: 'back-glass-repair',
    title: 'Back-Glass & Housing Replacement',
    category: 'Cosmetic & Structural',
    iconName: 'Shield',
    shortDescription: 'Replace cracked rear glass panels and bent phone housings to restore structural integrity and appearance.',
    fullDescription: 'Modern phones feature sleek glass backings that can crack or splinter upon impact. Sharp glass fragments pose injury risk and allow moisture inside. We replace rear glass and bent frames.',
    symptoms: [
      'Spiderweb cracking on rear phone glass',
      'Glass shards flaking off back cover',
      'Bent aluminium frame causing screen to lift',
      'Compromised internal seal exposing battery to elements',
    ],
    diagnosticConsiderations: [
      'Frame straightness assessment to prevent stress on new back glass',
      'Wireless charging coil and NFC antenna protection during glass removal',
    ],
    supportedDevices: ['Glass-Back Android Models', 'iPhone 8 through 15 Series'],
    assessmentProcess: [
      'Housing condition inspection',
      'Frame alignment assessment',
      'Estimate provided for rear glass or full housing replacement',
      'Careful bonding with specialized phone adhesive',
    ],
    estimateApprovalExplanation: 'Pricing depends on whether rear glass panel replacement or full housing chassis is selected.',
    faqs: [
      {
        question: 'Can broken back glass cause further phone damage?',
        answer: 'Yes. Glass cracks allow moisture, dust, and pocket sweat to penetrate directly toward the battery and motherboard.',
      },
    ],
    enabled: true,
    order: 9,
  },
  {
    id: 'water-damage-assessment',
    slug: 'water-damage-assessment',
    title: 'Water Damage Assessment & Treatment',
    category: 'Emergency Service',
    iconName: 'Droplets',
    shortDescription: 'Emergency teardown, corrosion ultrasonic cleaning, and electrical diagnosis for liquid-exposed phones.',
    fullDescription: 'Liquid ingress initiates rapid electrochemical corrosion across live circuitry. Immediate disassembly, battery disconnection, and ultrasonic cleaning of affected components offers the best chance of revival.',
    symptoms: [
      'Phone dropped in water, tea, or rain',
      'Device became hot and turned off immediately after liquid contact',
      'Fogging or moisture droplets visible inside camera lenses',
      'Liquid Damage Indicator (LDI) sticker turned red',
      'Unresponsive buttons, charging port warning, or erratic behaviour',
    ],
    diagnosticConsiderations: [
      'Immediate battery disconnect to halt active electrolysis and galvanic corrosion',
      'Microscopic inspection of solder joints and capacitor corrosion under EMI shields',
      'Ultrasonic cleaning in electronics-safe solvent followed by controlled drying',
    ],
    supportedDevices: ['All Android Smartphones', 'All iPhone Models'],
    assessmentProcess: [
      'Immediate safe intake and battery disconnection',
      'Ultrasonic cleaning and dehydration',
      'Detailed diagnostic assessment of component damage and estimate for parts if needed',
      'Comprehensive functional test of display, cameras, sound, and charging',
    ],
    estimateApprovalExplanation: 'We provide an initial diagnostic and ultrasonic cleaning service estimate. Any hardware part replacements needed are quoted separately for your approval.',
    faqs: [
      {
        question: 'Should I put my wet phone in raw rice?',
        answer: 'No. Rice does not stop electrochemical corrosion inside the phone and rice dust often clogs charging ports and speaker grilles. Turn the phone off immediately and bring it to our shop.',
      },
    ],
    enabled: true,
    order: 10,
  },
];

export const INITIAL_ACCESSORIES: AccessoryItem[] = [
  {
    id: 'acc-fast-charger-25w',
    name: '25W USB-C Fast Charger Adapter',
    category: 'chargers',
    brand: 'Standard Mobile Accessories',
    description: 'Compact USB-C PD fast wall charger suitable for modern Android phones and supported iPhones.',
    pricePaise: 49900, // ₹499
    inStock: true,
    featured: true,
  },
  {
    id: 'acc-type-c-cable-braided',
    name: 'Heavy Duty Braided USB Type-C Cable (1m)',
    category: 'chargers',
    brand: 'Quality Accessories',
    description: 'Durable nylon braided Type-C to Type-C cable supporting fast charging and high-speed data transfer.',
    pricePaise: 19900, // ₹199
    inStock: true,
    featured: true,
  },
  {
    id: 'acc-earphones-35mm',
    name: 'In-Ear Wired Earphones with Microphone (3.5mm Jack)',
    category: 'earphones',
    brand: 'Audio Essentials',
    description: 'Comfortable in-ear headphones with inline microphone and call answer button for crystal clear calling.',
    pricePaise: 24900, // ₹249
    inStock: true,
    featured: true,
  },
  {
    id: 'acc-powerbank-10000mah',
    name: '10,000 mAh Dual Output Slim Power Bank',
    category: 'power_banks',
    brand: 'Power Plus',
    description: 'Portable compact power bank with dual USB outputs and LED battery charge level indicators.',
    pricePaise: 89900, // ₹899
    inStock: true,
    featured: true,
  },
  {
    id: 'acc-tempered-glass',
    name: 'Edge-to-Edge 9H Tempered Glass Screen Protector',
    category: 'protection',
    brand: 'Armor Shield',
    description: 'High-clarity impact-resistant tempered glass for popular Android and iPhone models. Applied in-shop.',
    pricePaise: 14900, // ₹149
    inStock: true,
    featured: false,
  },
];

export const FAQ_ITEMS = [
  {
    question: 'Which Android brands can you repair?',
    answer: 'We service popular Android smartphone brands including Samsung, Xiaomi, Redmi, POCO, Vivo, Oppo, Realme, OnePlus, Motorola, Google Pixel, and others, subject to spare part availability for your specific model.',
  },
  {
    question: 'Do you repair iPhones?',
    answer: 'Yes. We handle hardware and software assessment and repairs for supported iPhone models, including screen replacement, battery renewal, charging port service, and camera issues.',
  },
  {
    question: 'Can I request an estimate before visiting?',
    answer: 'Yes! You can use our online "Book a Repair" form or contact Debasish directly on WhatsApp (+91 97327 89938). While final confirmation requires in-person diagnostic inspection, we can often give you an indicative range.',
  },
  {
    question: 'How do I know whether a part is available?',
    answer: 'You can message us your exact device brand and model on WhatsApp before your visit. We check current stock and part availability for you immediately.',
  },
  {
    question: 'Can I track the progress of my repair?',
    answer: 'Yes. Every repair job is assigned a unique reference (e.g. MRH-2026-XXXX). You can enter your repair reference on our "Repair Status" page to view the current status and updates.',
  },
  {
    question: 'Is a warranty available for my repair?',
    answer: 'Eligible part replacements include a specific warranty as outlined in your repair documentation. Warranty coverage and duration are discussed transparently with you before work begins.',
  },
  {
    question: 'What should I do if my phone gets wet?',
    answer: 'Turn the phone off immediately and do not plug it into a charger. Do not use raw rice, which can introduce starch and dust into ports. Bring it to Mobile Repairing House in Dunlop as quickly as possible for safe battery disconnection and corrosion treatment.',
  },
  {
    question: 'Where is Mobile Repairing House located?',
    answer: 'We are located at Bhajan Complex, 139, Barrackpore Trunk Road, Dunlop, Saket Nagar, Bonhooghly, Baranagar, Kolkata, West Bengal 700108. Our Google Maps Plus Code is M92H+Q4.',
  },
  {
    question: 'How can I contact the shop?',
    answer: 'You can call Debasish directly at +91 97327 89938 or send a WhatsApp message anytime at +91 97327 89938.',
  },
];


// No mock stock - inventory stock is managed exclusively by Owner and Staff
export const INITIAL_INVENTORY: InventoryProduct[] = [];

// No mock serialized units - units are ingested exclusively by Owner and Staff
export const INITIAL_SERIALIZED_UNITS: SerializedUnit[] = [];
