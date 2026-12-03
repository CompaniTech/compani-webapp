import { alenviAxios } from '@api/ressources/alenviAxios';

export default {
  async create (payload) {
    await alenviAxios.post(`${process.env.API_HOSTNAME}/studytracks`, payload);
  },
  async update (id, payload) {
    await alenviAxios.put(`${process.env.API_HOSTNAME}/studytracks/${id}`, payload);
  },
  async list (params) {
    const studyTracks = await alenviAxios.get(`${process.env.API_HOSTNAME}/studytracks`, { params });

    return studyTracks.data.data.studyTracks;
  },
};
