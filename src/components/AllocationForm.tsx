import { FormEvent, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

type CaseFinish = 'titanium' | 'carbon-dlc';
type SubmitState = 'idle' | 'submitting' | 'confirmed';

interface FieldErrors {
  fullName?: string;
  email?: string;
}

export function AllocationForm() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [caseFinish, setCaseFinish] = useState<CaseFinish>('titanium');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitState, setSubmitState] = useState<SubmitState>('idle');
  const [dossierRef, setDossierRef] = useState('');

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors: FieldErrors = {};

    if (fullName.trim().length < 2) {
      nextErrors.fullName = 'Enter your full name (at least 2 characters) to open a dossier.';
    }
    const emailValue = email.trim();
    if (!emailValue || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) {
      nextErrors.email =
        'Enter a valid email address (for example, name@atelier-client.ch) to receive calibration notes.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSubmitState('submitting');

    window.setTimeout(() => {
      const code = `K04-${caseFinish === 'titanium' ? 'TI' : 'DLC'}-${String(
        (fullName.trim().length * 37 + emailValue.length * 13) % 900 + 100
      )}`;
      setDossierRef(code);
      setSubmitState('confirmed');
    }, 360);
  };

  const resetForm = () => {
    setFullName('');
    setEmail('');
    setCity('');
    setCaseFinish('titanium');
    setErrors({});
    setSubmitState('idle');
    setDossierRef('');
  };

  return (
    <section id="reserve" className="section-reserve" aria-labelledby="reserve-heading">
      <div className="container">
        <div className="reserve-grid">
          <div className="reserve-copy">
            <span className="eyebrow">PRIVATE BENCH ALLOCATION</span>
            <h2 id="reserve-heading" className="section-title">
              Request the Calibre K-04 Technical Dossier.
            </h2>
            <p className="prose-body">
              Each movement is assembled and timed by one watchmaker in Biel/Bienne. Register your
              preferred case metallurgy to receive the engineering drawings, bench timing sheet, and
              private viewing schedule.
            </p>
            <dl className="atelier-coords">
              <div>
                <dt className="mono-label">WORKSHOP</dt>
                <dd className="mono-value">Seevorstadt 44, 2502 Biel/Bienne</dd>
              </div>
              <div>
                <dt className="mono-label">COORDINATES</dt>
                <dd className="mono-value">47°08′12″N · 07°14′41″E</dd>
              </div>
            </dl>
          </div>

          <div className="reserve-panel">
            {submitState === 'confirmed' ? (
              <div className="form-confirmation" role="status" aria-live="polite">
                <div className="status-header is-success">
                  <CheckCircle2 size={20} strokeWidth={1.6} aria-hidden="true" />
                  <span className="mono-label">DOSSIER LOGGED</span>
                </div>
                <h3 className="cell-title">Allocation inquiry recorded ({dossierRef}).</h3>
                <p className="prose-body">
                  Recorded for <strong>{fullName.trim()}</strong> ({email.trim()}) with{' '}
                  {caseFinish === 'titanium'
                    ? 'Brushed Grade 5 Titanium'
                    : 'Matte Carbon DLC'}{' '}
                  case preference. This prototype preview stores inquiries locally in memory only.
                </p>
                <button type="button" className="btn-tactile" onClick={resetForm}>
                  Register another specification
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="atelier-form">
                <div className="form-field">
                  <label htmlFor="client-name" className="field-label">
                    Full Name
                  </label>
                  <input
                    id="client-name"
                    name="fullName"
                    type="text"
                    autoComplete="name"
                    required
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
                    }}
                    aria-invalid={Boolean(errors.fullName)}
                    aria-describedby={errors.fullName ? 'client-name-error' : undefined}
                    placeholder="Lukas Meyer"
                    className="field-input"
                    disabled={submitState === 'submitting'}
                  />
                  {errors.fullName && (
                    <p id="client-name-error" className="field-error" role="alert">
                      <AlertCircle size={15} strokeWidth={1.7} aria-hidden="true" />
                      <span>{errors.fullName}</span>
                    </p>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="client-email" className="field-label">
                    Email Address
                  </label>
                  <input
                    id="client-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'client-email-error' : undefined}
                    placeholder="lukas@horology-archive.ch"
                    className="field-input"
                    disabled={submitState === 'submitting'}
                  />
                  {errors.email && (
                    <p id="client-email-error" className="field-error" role="alert">
                      <AlertCircle size={15} strokeWidth={1.7} aria-hidden="true" />
                      <span>{errors.email}</span>
                    </p>
                  )}
                </div>

                <div className="form-field">
                  <label htmlFor="client-city" className="field-label">
                    City (Optional)
                  </label>
                  <input
                    id="client-city"
                    name="city"
                    type="text"
                    autoComplete="address-level2"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Zurich, Geneva, Jakarta"
                    className="field-input"
                    disabled={submitState === 'submitting'}
                  />
                </div>

                <fieldset className="form-fieldset" disabled={submitState === 'submitting'}>
                  <legend className="field-label">Preferred Case Metallurgy</legend>
                  <div className="radio-group">
                    <label className="radio-option">
                      <input
                        type="radio"
                        name="caseFinish"
                        value="titanium"
                        checked={caseFinish === 'titanium'}
                        onChange={() => setCaseFinish('titanium')}
                      />
                      <span className="radio-copy">
                        <span className="radio-title">Brushed Grade 5 Titanium</span>
                        <span className="radio-sub">Natural satin lugs, exposed bevel anglage</span>
                      </span>
                    </label>
                    <label className="radio-option">
                      <input
                        type="radio"
                        name="caseFinish"
                        value="carbon-dlc"
                        checked={caseFinish === 'carbon-dlc'}
                        onChange={() => setCaseFinish('carbon-dlc')}
                      />
                      <span className="radio-copy">
                        <span className="radio-title">Matte Carbon DLC</span>
                        <span className="radio-sub">Micro-blasted black coating, amber index accents</span>
                      </span>
                    </label>
                  </div>
                </fieldset>

                <button
                  type="submit"
                  className="btn-primary-submit"
                  disabled={submitState === 'submitting'}
                >
                  {submitState === 'submitting'
                    ? 'Recording specification...'
                    : 'Request Calibre K-04 Dossier'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
