// ============================================================
// utils/pdfParser.js - PDF Text Extraction
// ============================================================
// Wraps pdf-parse to extract clean text from uploaded PDF buffers.

const pdfParse = require("pdf-parse");

/**
 * Extracts plain text from a PDF file buffer.
 * @param {Buffer} fileBuffer - The raw buffer of the uploaded PDF file
 * @returns {Promise<string>} - Extracted text content
 */
async function extractTextFromPDF(fileBuffer) {
  try {
    // pdf-parse returns an object with a .text property
    const data = await pdfParse(fileBuffer);

    if (!data || !data.text) {
      throw new Error("No text could be extracted from the PDF.");
    }

    // Clean up the text: normalize whitespace, remove null chars
    const cleanedText = data.text
      .replace(/\x00/g, "") // remove null bytes
      .replace(/\r\n/g, "\n") // normalize line endings
      .replace(/\n{3,}/g, "\n\n") // collapse excessive blank lines
      .trim();

    if (cleanedText.length < 50) {
      throw new Error(
        "PDF text is too short. It may be a scanned image PDF without selectable text."
      );
    }

    return cleanedText;
  } catch (err) {
    if (err.message.includes("too short") || err.message.includes("No text")) {
      throw err; // re-throw our custom errors
    }
    throw new Error(`Failed to parse PDF: ${err.message}`);
  }
}

module.exports = { extractTextFromPDF };
