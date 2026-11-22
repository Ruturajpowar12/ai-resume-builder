export function buildJsonMessages(systemInstructions, userInput) {
  const input = typeof userInput === 'string' ? userInput : JSON.stringify(userInput);

  return [
    {
      role: 'system',
      content: `${systemInstructions}\nReturn one valid JSON value. Do not include markdown fences or commentary.`,
    },
    { role: 'user', content: input },
  ];
}
