import ui from '@/content/layout/ui.json';
/**
 * Web3Forms integration for LDII.
 *
 * Every form on the website is delivered to the LDII inbox through the
 * official Web3Forms access key below. The key is a public client-side key,
 * so it is safe to ship in the browser bundle.
 */

export const WEB3FORMS_ACCESS_KEY = '52326314-06b9-40de-b232-342d664b36d1';

const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit';

export type SubmitResult = {
  ok: boolean;
  message: string;
};

const GENERIC_ERROR = ui.forms.genericError;

const HONEYPOT_FIELD = 'website_alt';

const asText = (value: string | File | null): string => {
  if (typeof value !== 'string') return '';
  return value.trim();
};

type SubmitOptions = {
  /** Subject line shown in the LDII inbox. */
  subject: string;
  /** Extra context fields (form name, page, etc). */
  extra?: Record<string, string>;
};

/**
 * Submits a real DOM form to the LDII Web3Forms inbox.
 * The honeypot is checked first; when it is filled the request is silently
 * skipped and a normal success message is returned so bots learn nothing.
 */
export async function submitFormToInbox(
  form: HTMLFormElement,
  options: SubmitOptions
): Promise<SubmitResult> {
  const formData = new FormData(form);

  if (asText(formData.get(HONEYPOT_FIELD))) {
    return { ok: true, message: ui.forms.received };
  }

  const payload: Record<string, string> = {
    access_key: WEB3FORMS_ACCESS_KEY,
    subject: options.subject,
    from_name: 'LDII Website',
    ...(options.extra || {}),
  };

  formData.forEach((value, key) => {
    if (key === HONEYPOT_FIELD || key === 'access_key') return;
    const text = asText(value);
    if (!text) return;
    payload[key] = text;
  });

  try {
    const response = await fetch(WEB3FORMS_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const responseText = await response.text();

    let parsed: any = null;
    try {
      parsed = responseText ? JSON.parse(responseText) : null;
    } catch {
      parsed = null;
    }

    const serverMessageRaw =
      parsed?.message ?? parsed?.meta?.message ?? parsed?.meta?.detail ?? responseText;
    const serverMessage = typeof serverMessageRaw === 'string' ? serverMessageRaw.trim() : '';

    const isSuccess = response.ok && parsed?.success === true;

    if (isSuccess) {
      return {
        ok: true,
        message: ui.forms.delivered,
      };
    }

    if (serverMessage.toLowerCase().includes('spam')) {
      return {
        ok: false,
        message: ui.forms.notVerified,
      };
    }

    return {
      ok: false,
      message: serverMessage || GENERIC_ERROR,
    };
  } catch {
    return {
      ok: false,
      message: ui.forms.noConnection,
    };
  }
}