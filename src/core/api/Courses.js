import axios from 'axios';
import { alenviAxios } from '@api/ressources/alenviAxios';
import { WEBAPP, OPERATIONS, QUESTIONNAIRE } from '@data/constants';

export default {
  async list (filterParams) {
    const params = { ...filterParams, origin: WEBAPP };
    const courses = await alenviAxios.get(`${process.env.API_HOSTNAME}/courses`, { params });
    return courses.data.data.courses;
  },
  async listTrainersBilling (params) {
    const trainers = await alenviAxios.get(`${process.env.API_HOSTNAME}/courses/trainers-billing`, { params });
    return trainers.data.data.trainers;
  },
  async create (payload) {
    const course = await alenviAxios.post(`${process.env.API_HOSTNAME}/courses`, payload);

    return course.data.data.course;
  },
  async getById (courseId) {
    const params = { action: OPERATIONS, origin: WEBAPP };
    const course = await alenviAxios.get(`${process.env.API_HOSTNAME}/courses/${courseId}`, { params });
    return course.data.data.course;
  },
  async getFollowUp (courseId, params = null) {
    const course = await alenviAxios.get(`${process.env.API_HOSTNAME}/courses/${courseId}/follow-up`, { params });
    return course.data.data.followUp;
  },
  async getQuestionnaireAnswers (courseId) {
    const course = await alenviAxios.get(`${process.env.API_HOSTNAME}/courses/${courseId}/activities`);
    return course.data.data.questionnaireAnswers;
  },
  async getCourseQuestionnaires (courseId) {
    const course = await alenviAxios.get(`${process.env.API_HOSTNAME}/courses/${courseId}/questionnaires`);
    return course.data.data.questionnaires;
  },
  async update (courseId, payload) {
    const course = await alenviAxios.put(`${process.env.API_HOSTNAME}/courses/${courseId}`, payload);
    return course.data.data.course;
  },
  async delete (courseId) {
    await alenviAxios.delete(`${process.env.API_HOSTNAME}/courses/${courseId}`);
  },
  async sendSMS (courseId, payload) {
    await alenviAxios.post(`${process.env.API_HOSTNAME}/courses/${courseId}/sms`, payload);
  },
  async getSMSHistory (courseId) {
    const sms = await alenviAxios.get(`${process.env.API_HOSTNAME}/courses/${courseId}/sms`);
    return sms.data.data.sms;
  },
  async addTrainee (courseId, payload) {
    await alenviAxios.put(`${process.env.API_HOSTNAME}/courses/${courseId}/trainees`, payload);
  },
  async deleteTrainee (courseId, traineeId) {
    await alenviAxios.delete(`${process.env.API_HOSTNAME}/courses/${courseId}/trainees/${traineeId}`);
  },
  downloadAttendanceSheet (courseId, params) {
    return alenviAxios.get(
      `${process.env.API_HOSTNAME}/courses/${courseId}/attendance-sheets`,
      { params, responseType: 'arraybuffer', headers: { Accept: 'application/pdf' } }
    );
  },
  downloadCompletionCertificates (courseId, params) {
    return alenviAxios.get(
      `${process.env.API_HOSTNAME}/courses/${courseId}/completion-certificates`,
      { params, responseType: 'arraybuffer', headers: { Accept: 'application/zip' } }
    );
  },
  async addAccessRule (courseId, payload) {
    await alenviAxios.post(`${process.env.API_HOSTNAME}/courses/${courseId}/accessrules`, payload);
  },
  async deleteAccessRule (courseId, accessRuleId) {
    await alenviAxios.delete(`${process.env.API_HOSTNAME}/courses/${courseId}/accessrules/${accessRuleId}`);
  },
  getConvocationUrl (courseId) {
    return `${process.env.API_HOSTNAME}/courses/${courseId}/convocations`;
  },
  async downloadConvocation (courseId) {
    return alenviAxios.get(
      this.getConvocationUrl(courseId),
      { responseType: 'arraybuffer', headers: { Accept: 'application/pdf' } }
    );
  },
  async addCompany (courseId, payload) {
    await alenviAxios.put(`${process.env.API_HOSTNAME}/courses/${courseId}/companies`, payload);
  },
  async deleteCompany (courseId, companyId) {
    await alenviAxios.delete(`${process.env.API_HOSTNAME}/courses/${courseId}/companies/${companyId}`);
  },
  async downloadTrainingContract (courseId, payload) {
    return alenviAxios.post(
      `${process.env.API_HOSTNAME}/courses/${courseId}/trainingcontracts`,
      payload,
      { responseType: 'arraybuffer', headers: { Accept: 'application/pdf' } }
    );
  },
  async getFromNotLogged (courseId) {
    const params = { action: QUESTIONNAIRE };
    const course = await axios.get(`${process.env.API_HOSTNAME}/courses/${courseId}`, { params });

    return course.data.data.course;
  },
  async addTrainer (courseId, payload) {
    await alenviAxios.put(`${process.env.API_HOSTNAME}/courses/${courseId}/trainers`, payload);
  },
  async deleteTrainer (courseId, trainerId) {
    await alenviAxios.delete(`${process.env.API_HOSTNAME}/courses/${courseId}/trainers/${trainerId}`);
  },
  async updateTrainer (courseId, trainerId, payload) {
    await alenviAxios.put(`${process.env.API_HOSTNAME}/courses/${courseId}/trainers/${trainerId}`, payload);
  },
  async addTutor (courseId, payload) {
    await alenviAxios.put(`${process.env.API_HOSTNAME}/courses/${courseId}/tutors`, payload);
  },
  async deleteTutor (courseId, tutorId) {
    await alenviAxios.delete(`${process.env.API_HOSTNAME}/courses/${courseId}/tutors/${tutorId}`);
  },
  async uploadTraineesCsv (courseId, payload) {
    await alenviAxios.put(`${process.env.API_HOSTNAME}/courses/${courseId}/trainees-csv`, payload);
  },
  async uploadSingleCoursesCsv (payload) {
    await alenviAxios.post(`${process.env.API_HOSTNAME}/courses/single-courses-csv`, payload);
  },
  async uploadCollectiveCourseCsv (payload) {
    await alenviAxios.post(`${process.env.API_HOSTNAME}/courses/collective-courses-csv`, payload);
  },
  async downloadAllDocuments (courseId, params) {
    return alenviAxios.get(
      `${process.env.API_HOSTNAME}/courses/${courseId}/all-documents`,
      { params, responseType: 'arraybuffer', headers: { Accept: 'application/zip' } }
    );
  },
  async addBillingPurchase (courseId, payload) {
    await alenviAxios.post(`${process.env.API_HOSTNAME}/courses/${courseId}/billingpurchases`, payload);
  },
  async updateBillingPurchase (courseId, billingPurchaseId, payload) {
    await alenviAxios.put(
      `${process.env.API_HOSTNAME}/courses/${courseId}/billingpurchases/${billingPurchaseId}`,
      payload
    );
  },
  async addInterruption (courseId, payload) {
    await alenviAxios.post(`${process.env.API_HOSTNAME}/courses/${courseId}/interruptions`, payload);
  },
  async updateInterruption (courseId, interruptionId, payload) {
    await alenviAxios.put(`${process.env.API_HOSTNAME}/courses/${courseId}/interruptions/${interruptionId}`, payload);
  },
  async deleteInterruption (courseId, interruptionId) {
    await alenviAxios.delete(`${process.env.API_HOSTNAME}/courses/${courseId}/interruptions/${interruptionId}`);
  },
  async deleteBillingPurchase (courseId, billingPurchaseId) {
    await alenviAxios.delete(`${process.env.API_HOSTNAME}/courses/${courseId}/billingpurchases/${billingPurchaseId}`);
  },
};
