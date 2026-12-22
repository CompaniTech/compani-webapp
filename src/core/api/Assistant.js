import { alenviAxios } from '@api/ressources/alenviAxios';

export default {
  async ask (payload) {
    const response = await alenviAxios.post(`${process.env.API_HOSTNAME}/assistant/ask`, payload);
    return response.data.data;
  },
  async getAnswer (taskId) {
    const response = await alenviAxios.get(`${process.env.API_HOSTNAME}/assistant/ask/${taskId}`);
    return response.data.data;
  },
  async saveQuery (payload) {
    await alenviAxios.post(`${process.env.API_HOSTNAME}/assistant/queries`, payload);
  },
  async listQueries () {
    const response = await alenviAxios.get(`${process.env.API_HOSTNAME}/assistant/queries`);
    return response.data.data.queries;
  },
  async runQuery (queryId, payload) {
    const response = await alenviAxios
      .post(`${process.env.API_HOSTNAME}/assistant/queries/${queryId}/run`, payload);
    return response.data.data;
  },
  async removeQuery (queryId) {
    await alenviAxios.delete(`${process.env.API_HOSTNAME}/assistant/queries/${queryId}`);
  },
};
