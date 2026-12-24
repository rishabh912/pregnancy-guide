/** Stands in for Workers AI. Give it an answer, or an Error to throw, or a function of the model's name that returns one. It keeps what it was asked. */
export function fakeAi(reply) {
  const asked = [];
  return {
    asked,
    async run(model, input) {
      asked.push({ model, ...input });
      const answer = typeof reply === 'function' ? await reply(model) : reply;
      if (answer instanceof Error) throw answer;
      return typeof answer === 'string' ? { response: answer } : answer;
    },
  };
}

export const fakeLimit = (left) => ({ idFromName: (n) => n, get: () => ({ take: async () => left-- > 0 }) });
