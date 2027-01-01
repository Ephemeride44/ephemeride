import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { launchImageLibraryAsync } from "expo-image-picker";

import { supabase } from "@/lib/supabase";

export interface PickedImage {
  uri: string;
  width: number;
  height: number;
}

/** Ouvre la galerie. Null si rien n'est choisi. */
export async function pickImage({ square = false } = {}): Promise<PickedImage | null> {
  const result = await launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: square,
    aspect: square ? [1, 1] : undefined,
    quality: 1,
  });
  return result.canceled ? null : result.assets[0];
}

/** Dimensions réduites pour tenir dans un carré de `max` pixels, sans agrandir. */
export function fitWithin({ width, height }: { width: number; height: number }, max: number) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Réduit l'image, l'envoie dans un espace de stockage et rend son adresse publique. */
export async function uploadImage(image: PickedImage, bucket: string, folder: string, max: number): Promise<string> {
  const rendered = await ImageManipulator.manipulate(image.uri).resize(fitWithin(image, max)).renderAsync();
  const { base64 } = await rendered.saveAsync({ format: SaveFormat.WEBP, compress: 0.82, base64: true });
  if (!base64) throw new Error("Image illisible.");
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));

  const path = `${folder}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.webp`;
  const storage = supabase.storage.from(bucket);
  const { error } = await storage.upload(path, bytes.buffer, { contentType: "image/webp" });
  if (error) throw error;
  return storage.getPublicUrl(path).data.publicUrl;
}

/** Chemin de stockage d'une image, depuis son adresse publique. */
export function storagePath(url: string, bucket: string): string | null {
  const [, path] = url.split("?")[0].split(`/${bucket}/`);
  return path ? decodeURIComponent(path) : null;
}
