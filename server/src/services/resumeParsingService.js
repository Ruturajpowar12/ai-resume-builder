import { readFile } from 'node:fs/promises';
import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';

const MAX_TEXT_LENGTH = 100_000;
const MAX_PDF_PAGES = 30;

function invalidResumeError(message) {
  const error = new Error(message);
  error.statusCode = 422;
  return error;
}

export async function extractResumeText(filePath, mimeType) {
  const fileBuffer = await readFile(filePath);
  let text;

  if (mimeType === 'application/pdf') {
    try {
      const parser = new PDFParse({ data: fileBuffer });
      try {
      const result = await parser.getText({ first: MAX_PDF_PAGES });
      text = result.text;
      } finally {
        await parser.destroy();
      }
    } catch {
      throw invalidResumeError('This PDF could not be read. Please upload a valid PDF file.');
    }
  } else if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    try {
      const result = await mammoth.extractRawText({ buffer: fileBuffer });
      text = result.value;
    } catch {
      throw invalidResumeError('This DOCX file could not be read. Please upload a valid DOCX file.');
    }
  } else {
    throw invalidResumeError('Only PDF and DOCX resumes can be parsed.');
  }

  const cleanText = text?.replace(/\u0000/g, '').trim();
  if (!cleanText) {
    throw invalidResumeError('No readable text was found. The resume may be scanned or empty.');
  }

  return cleanText.slice(0, MAX_TEXT_LENGTH);
}
