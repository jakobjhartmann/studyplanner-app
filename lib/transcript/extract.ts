/** PDF to text in the browser. The file is never uploaded. */
export async function extractText(file: Blob): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  try {
    const doc = await task.promise;
    const pages: string[] = [];
    for (let p = 1; p <= doc.numPages; p += 1) {
      const { items } = await (await doc.getPage(p)).getTextContent();
      pages.push(joinLines(items.filter((i) => "str" in i)));
    }
    return pages.join("\n");
  } finally {
    await task.destroy();
  }
}

/** Items on the same baseline form one line. */
export function joinLines(items: { str: string; transform: number[] }[]): string {
  let text = "";
  let baseline: number | undefined;
  for (const { str, transform } of items) {
    if (baseline !== undefined && transform[5] !== baseline) text += "\n";
    text += str;
    baseline = transform[5];
  }
  return text;
}
