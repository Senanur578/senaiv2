export const GLOBAL_NEGATIVE_PROMPT = "low quality, blurry, distorted, deformed, text, watermark, plain background, bad composition, poorly lit";

export const QUICK_SET_POSES = [
  {
    name: "Stüdyo Ön",
    build: (productName: string) => `Professional studio photography of ${productName}, front view, soft studio lighting, clean solid backdrop, sharp focus, 8k resolution, photorealistic`,
  },
  {
    name: "45 Derece",
    build: (productName: string) => `Professional studio photography of ${productName}, 45 degree angle view, moody dramatic lighting, dark background, sharp focus, high fashion styling`,
  },
  {
    name: "Flat Lay",
    build: (productName: string) => `Top down flat lay photography of ${productName}, minimal composition, marble surface background, soft natural lighting from window, aesthetically pleasing`,
  },
  {
    name: "Yaşam Tarzı",
    build: (productName: string) => `Lifestyle editorial photography of ${productName}, placed in a modern cozy living room, warm sunlight streaming in, shallow depth of field, high end aesthetic`,
  },
  {
    name: "Detay",
    build: (productName: string) => `Extreme macro close-up photography of ${productName}, highlighting texture and details, cinematic lighting, very shallow depth of field, sharp foreground`,
  },
  {
    name: "Dark Minimal",
    build: (productName: string) => `Sleek dark minimal photography of ${productName}, resting on a black podium, single spotlight from above, high contrast, luxurious vibe`,
  }
];

export const MANNEQUIN_SET_POSES = [
  {
    name: "Yürüyüş",
    build: (productName: string, mannequin: any) => `Full body fashion photography of ${mannequin?.name || 'model'} wearing ${productName}, walking dynamically down a bright city street, motion blur background, sunny day, editorial style`,
  },
  {
    name: "Minimalist",
    build: (productName: string, mannequin: any) => `Fashion portrait of ${mannequin?.name || 'model'} wearing ${productName}, posing against a blank white studio wall, minimal styling, crisp lighting, high fashion magazine cover`,
  },
  {
    name: "Sokak Modası",
    build: (productName: string, mannequin: any) => `Streetwear photography of ${mannequin?.name || 'model'} wearing ${productName}, standing in an urban alleyway, neon lights in background, edgy mood, flash photography`,
  },
  {
    name: "Lifestyle",
    build: (productName: string, mannequin: any) => `Candid lifestyle shot of ${mannequin?.name || 'model'} wearing ${productName}, sitting at a chic outdoor cafe, laughing naturally, soft daylight, 35mm film aesthetic`,
  },
  {
    name: "Dinamik",
    build: (productName: string, mannequin: any) => `Dynamic high-energy shot of ${mannequin?.name || 'model'} wearing ${productName}, mid-jump in a bright studio, colorful backdrop, sharp focus, frozen motion`,
  },
  {
    name: "Detay",
    build: (productName: string, mannequin: any) => `Close up crop photography focusing on ${productName} worn by ${mannequin?.name || 'model'}, torso shot, detailed texture, beautiful studio lighting, elegant posture`,
  }
];
