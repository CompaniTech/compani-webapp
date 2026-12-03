import { ref } from 'vue';
import { required, minLength, maxLength } from '@vuelidate/validators';
import { REQUIRED_LABEL } from '@data/constants';

export const usePassword = () => {
  const passwordValidation = ref({ required, minLength: minLength(8), maxLength: maxLength(72) });

  const passwordError = (validationObj) => {
    if (validationObj.required.$response === false) return REQUIRED_LABEL;
    if (validationObj.minLength.$response === false) return 'Le mot de passe doit contenir au minimum 8 caractères.';
    if (validationObj.maxLength.$response === false) return 'Le mot de passe doit contenir au maximum 72 caractères.';
    return '';
  };

  const passwordConfirmError = (validationObj) => {
    if (validationObj.required.$response === false) return REQUIRED_LABEL;
    if (validationObj.sameAs.$response === false) return 'Le mot de passe doit être identique.';
    return 'Mot de passe invalide';
  };

  return {
    // Data
    passwordValidation,
    // Methods
    passwordError,
    passwordConfirmError,
  };
};
