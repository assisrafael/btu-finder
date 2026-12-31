import { defineMessages } from './i18n.tsx';

export const backupMessages = defineMessages({
  'pt-BR': {
    title: 'Cópia de segurança',
    about: 'Um arquivo com os imóveis, os ambientes e os ajustes. Nada é enviado.',
    save: 'Salvar em arquivo',
    restore: 'Restaurar de arquivo',
    saved: (name: string) => `Cópia criada: ${name}`,
    partial: 'O que não pôde ser lido neste aparelho ficou fora da cópia.',
    question: 'Restaurar a cópia?',
    warning:
      'Os imóveis, ambientes e ajustes atuais são substituídos pelos do arquivo. Não é possível desfazer.',
    replace: 'Substituir',
    unsaved: 'Não foi possível ler os dados salvos neste aparelho. Nenhuma cópia foi criada.',
    invalid: 'Este arquivo está danificado ou não é uma cópia deste aplicativo. Nada foi alterado.',
    version:
      'Esta cópia é de uma versão que este aplicativo não conhece. Atualize o aplicativo e tente de novo. Nada foi alterado.',
    failed: 'Não foi possível guardar os dados neste aparelho. A cópia não foi restaurada.',
  },
  en: {
    title: 'Backup',
    about: 'A file with your locations, rooms and settings. Nothing is sent anywhere.',
    save: 'Save to a file',
    restore: 'Restore from a file',
    saved: (name: string) => `Copy created: ${name}`,
    partial: 'What could not be read on this device was left out of the copy.',
    question: 'Restore the copy?',
    warning:
      'The current locations, rooms and settings are replaced with those in the file. This cannot be undone.',
    replace: 'Replace',
    unsaved: 'The data saved on this device could not be read. No copy was created.',
    invalid: 'This file is damaged or is not a copy from this app. Nothing was changed.',
    version:
      'This copy is from a version this app does not know. Update the app and try again. Nothing was changed.',
    failed: 'The data could not be stored on this device. The copy was not restored.',
  },
});
