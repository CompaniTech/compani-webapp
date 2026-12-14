import { alenviAxios } from '@api/ressources/alenviAxios';

export default {
  async ask (payload) {
    const response = await alenviAxios.post(`${process.env.API_HOSTNAME}/assistant/ask`, payload);
    return response.data.data;
  },
};
