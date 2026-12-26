export async function shareText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch (error) {
    console.error("Could not copy the share summary to the clipboard.", error);
    throw new Error("Clipboard access is unavailable. Please copy the summary manually.");
  }
}
