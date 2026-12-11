import { ref } from 'vue';
import { required, minLength } from '@vuelidate/validators';
import { REQUIRED_LABEL } from '@data/constants';

const maxBytes = (value, size) => new TextEncoder().encode(value || '').length <= size;

export const usePassword = () => {
  const passwordValidation = ref({ required, minLength: minLength(8), maxBytes: value => maxBytes(value, 72) });

  const passwordError = (validationObj) => {
    if (validationObj.required.$response === false) return REQUIRED_LABEL;
    if (validationObj.minLength.$response === false) return 'Le mot de passe doit contenir au minimum 8 caractères.';
    if (validationObj.maxBytes.$response === false) return 'Le mot de passe est trop long.';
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
