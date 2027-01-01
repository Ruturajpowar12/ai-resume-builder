import { readFile } from 'node:fs/promises';
import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import { requestChatCompletion } from './llmService.js';

const MAX_TEXT_LENGTH = 100_000;
const MAX_PDF_PAGES = 30;
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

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
  } else if (IMAGE_TYPES.has(mimeType)) {
    const signatureIsValid = mimeType === 'image/png'
      ? fileBuffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
      : mimeType === 'image/jpeg'
        ? fileBuffer[0] === 0xff && fileBuffer[1] === 0xd8 && fileBuffer[fileBuffer.length - 2] === 0xff && fileBuffer[fileBuffer.length - 1] === 0xd9
        : fileBuffer.subarray(0, 4).toString() === 'RIFF' && fileBuffer.subarray(8, 12).toString() === 'WEBP';
    if (!signatureIsValid) throw invalidResumeError('This image could not be read. Upload a valid JPG, PNG, or WebP file.');

    const imageData = fileBuffer.toString('base64');
    text = await requestChatCompletion({
      messages: [{
        role: 'user',
        content: [
          { type: 'text', text: 'Read the resume shown in this image and return its visible text in reading order. Preserve names, dates, headings, skills, and descriptions. Do not infer or add information. If the image is not a resume, return the readable text without inventing details.' },
          { type: 'image_url', image_url: { url: `data:${mimeType};base64,${imageData}` } },
        ],
      }],
      temperature: 0,
    });
  } else {
    throw invalidResumeError('Only PDF, DOCX, JPG, PNG, or WebP resumes can be parsed.');
  }

  const cleanText = text?.replace(/\u0000/g, '').trim();
  if (!cleanText) {
    throw invalidResumeError('No readable text was found. The resume may be scanned or empty.');
  }

  return cleanText.slice(0, MAX_TEXT_LENGTH);
}
