import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getLabelByToken, decryptMessage, verifyPhone, recordScanAttempt, updateStatus, verifySMSCode, generateSMSCode, notifySender } from '../services/emotivaService';
import { EmotivaLabel } from '../types/emotiva';
import { Heart, Mail } from 'lucide-react';
import { supabase } from '../lib/supabase';

type Screen = 
  | 'loading'
  | 'invalid'
  | 'in_transit'
  | 'deterrence'
  | 'phone_verification'
  | 'preparation'
  | 'message'
  | 'thank_you'
  | 'opened'
  | 'wrong_number';

// Componente del logo de Emotiva
const EmotivaLogo = () => {
  return (
    <div className="flex items-center justify-center gap-2 mb-8" style={{ fontFamily: "'Playfair Display', serif" }}>
      <Heart className="w-4 h-4 text-[#1a1a1a]" strokeWidth={1.5} />
      <span className="text-sm tracking-wide text-[#1a1a1a]" style={{ fontWeight: 300 }}>
        emotiva
      </span>
    </div>
  );
};

export const MensajePublico = () => {
  const { token } = useParams<{ token: string }>();
  const [label, setLabel] = useState<EmotivaLabel | null>(null);
  const [screen, setScreen] = useState<Screen>('loading');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [smsCode, setSmsCode] = useState('');
  const [sentSmsCode, setSentSmsCode] = useState<string | null>(null);
  const [verificationAttempts, setVerificationAttempts] = useState(0);
  const [messageText, setMessageText] = useState('');
  const [showThankYou, setShowThankYou] = useState(false);
  const [fadeIn, setFadeIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setScreen('invalid');
      return;
    }

    loadLabel();
  }, [token]);

  useEffect(() => {
    if (label) {
      determineScreen();
    }
  }, [label]);

  useEffect(() => {
    // Fade in animation on load
    setTimeout(() => setFadeIn(true), 100);
  }, [screen]);

  useEffect(() => {
    if (screen === 'message' && messageText) {
      // Mostrar opción de agradecer después de 5 segundos
      const timer = setTimeout(() => {
        setShowThankYou(true);
      }, 5000);

      return () => clearTimeout(timer);
    }
  }, [screen, messageText]);

  const loadLabel = async () => {
    if (!token) {
      setError('Token no proporcionado');
      setScreen('invalid');
      return;
    }

    try {
      // Verificar si Supabase está disponible
      if (!supabase) {
        const errorMsg = 'Servicio no disponible. Supabase no está configurado. Verifica las variables de entorno VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.';
        console.error('MensajePublico error:', errorMsg);
        setError(errorMsg);
        setScreen('invalid');
        return;
      }

      const labelData = await getLabelByToken(token);
      
      if (!labelData) {
        const errorMsg = 'Enlace no válido. El token no fue encontrado.';
        console.error('MensajePublico error:', errorMsg);
        setError(errorMsg);
        setScreen('invalid');
        return;
      }

      setLabel(labelData);
      setError(null);
      
      // Registrar intento de escaneo (no crítico si falla)
      try {
        await recordScanAttempt(token, {
          city: undefined,
          user_agent: navigator.userAgent,
        });
      } catch (scanError) {
        console.warn('Error registrando intento de escaneo (no crítico):', scanError);
      }
    } catch (error: any) {
      const errorMsg = error?.message || `Error al cargar el mensaje: ${JSON.stringify(error)}`;
      console.error('MensajePublico error:', error);
      console.error('Error details:', {
        message: error?.message,
        code: error?.code,
        details: error?.details,
        hint: error?.hint,
        fullError: JSON.stringify(error, null, 2)
      });
      setError(errorMsg);
      setScreen('invalid');
    }
  };

  const determineScreen = () => {
    if (!label) return;

    if (label.status === 'opened') {
      setScreen('opened');
    } else if (label.status === 'in_transit') {
      setScreen('in_transit');
    } else if (label.status === 'delivered') {
      setScreen('preparation');
    } else {
      setScreen('invalid');
    }
  };

  const markAsOpened = async () => {
    if (!token || !label) return;

    try {
      await updateStatus(token, 'opened', {
        opened_at: new Date().toISOString(),
      });
      
      // Notificar al remitente
      await notifySender(token, 'opened', {
        recipient_name: label.recipient_name,
        time: new Date().toLocaleTimeString('es-AR'),
      });
    } catch (error) {
      console.error('Error marking as opened:', error);
    }
  };

  const handleDeterrenceContinue = () => {
    if (!label) return;

    if (label.tier === 'basic') {
      setScreen('preparation');
    } else {
      setScreen('phone_verification');
    }
  };

  const handleDeterrenceDecline = () => {
    setScreen('thank_you');
  };

  const handleSendSMSCode = async () => {
    if (!phoneNumber || !label) return;

    if (label.recipient_phone_hash && !verifyPhone(phoneNumber, label.recipient_phone_hash)) {
      setScreen('wrong_number');
      
      await notifySender(token!, 'wrong_attempt', {
        recipient_name: label.recipient_name,
      });
      return;
    }

    const code = generateSMSCode();
    setSentSmsCode(code);
    console.log('SMS Code (en producción se enviaría por SMS):', code);
    alert(`Código enviado (demo: ${code})`);
  };

  const handleVerifySMSCode = async () => {
    if (!sentSmsCode || !smsCode) return;

    const isValid = await verifySMSCode(phoneNumber, smsCode);
    
    if (isValid && smsCode === sentSmsCode) {
      setScreen('preparation');
      setVerificationAttempts(0);
    } else {
      const newAttempts = verificationAttempts + 1;
      setVerificationAttempts(newAttempts);
      
      if (newAttempts >= 3) {
        setScreen('wrong_number');
        
        if (label && token) {
          await notifySender(token, 'wrong_attempt', {
            recipient_name: label.recipient_name,
          });
        }
      } else {
        alert(`Código incorrecto. Intentos restantes: ${3 - newAttempts}`);
        setSmsCode('');
      }
    }
  };

  const handlePreparationReady = async () => {
    if (!label || !token) return;

    await markAsOpened();

    let message = '';
    if (label.message) {
      message = label.message;
    } else if (label.message_encrypted) {
      message = decryptMessage(label.message_encrypted);
    }
    
    setMessageText(message);
    setScreen('message');
    setFadeIn(false);
    setTimeout(() => setFadeIn(true), 100);
  };

  const handleThankYou = () => {
    setScreen('thank_you');
  };

  // Pantalla de carga
  if (screen === 'loading') {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-[#1a1a1a] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-500 text-sm" style={{ fontFamily: "'Inter', sans-serif" }}>Cargando...</p>
        </div>
      </div>
    );
  }

  // Token inválido o error
  if (screen === 'invalid') {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-4">
        <div className="text-center max-w-md w-full">
          <EmotivaLogo />
          <h1 className="text-2xl mb-4 text-[#1a1a1a]" style={{ fontFamily: "'Playfair Display', serif" }}>
            {error?.includes('Servicio no disponible') ? 'Servicio no disponible' : 'Enlace no válido'}
          </h1>
          <p className="text-gray-500 text-sm mb-4" style={{ fontFamily: "'Inter', sans-serif" }}>
            {error || 'Este enlace no es válido o ha expirado.'}
          </p>
          {error && error !== 'Enlace no válido. El token no fue encontrado.' && (
            <div className="mt-6 p-4 bg-gray-50 rounded text-left">
              <p className="text-xs text-gray-600 font-mono break-all" style={{ fontFamily: "'Inter', sans-serif" }}>
                {error}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (!label) return null;

  // En tránsito
  if (screen === 'in_transit') {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-4">
        <div className="text-center max-w-md w-full">
          <EmotivaLogo />
          <Mail className="w-12 h-12 text-gray-300 mx-auto mb-8" strokeWidth={1} />
          <h1 className="text-2xl mb-4 text-[#1a1a1a]" style={{ fontFamily: "'Playfair Display', serif" }}>
            Este paquete está en camino
          </h1>
          <p className="text-gray-500 text-sm mb-8" style={{ fontFamily: "'Inter', sans-serif" }}>
            Tu mensaje estará disponible cuando el paquete sea entregado.
          </p>
        </div>
      </div>
    );
  }

  // Ya fue leído
  if (screen === 'opened') {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-4">
        <div className="text-center max-w-md w-full">
          <EmotivaLogo />
          <h1 className="text-2xl mb-4 text-[#1a1a1a]" style={{ fontFamily: "'Playfair Display', serif" }}>
            Este mensaje ya fue leído
          </h1>
          <p className="text-gray-500 text-sm" style={{ fontFamily: "'Inter', sans-serif" }}>
            Este mensaje solo puede leerse una vez.
          </p>
        </div>
      </div>
    );
  }

  // Pantalla de disuasión (mantener funcionalidad pero simplificar diseño)
  if (screen === 'deterrence') {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-4">
        <div className="text-center max-w-md w-full">
          <EmotivaLogo />
          <h1 className="text-2xl mb-4 text-[#1a1a1a]" style={{ fontFamily: "'Playfair Display', serif" }}>
            {label.recipient_name}, este mensaje fue escrito solo para vos.
          </h1>
          <p className="text-gray-500 text-sm mb-12" style={{ fontFamily: "'Inter', sans-serif" }}>
            Si no sos {label.recipient_name}, por favor respetá su privacidad.
          </p>
          
          <div className="space-y-4">
            <button
              onClick={handleDeterrenceContinue}
              className="text-[#1a1a1a] text-sm underline decoration-1 underline-offset-4 hover:opacity-70 transition-opacity"
              style={{ fontFamily: "'Inter', sans-serif" }}
            >
              Soy {label.recipient_name}, quiero leer mi mensaje →
            </button>
            <div>
              <button
                onClick={handleDeterrenceDecline}
                className="text-gray-400 text-sm hover:text-gray-600 transition-colors"
                style={{ fontFamily: "'Inter', sans-serif" }}
              >
                No soy {label.recipient_name}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Verificación de teléfono (simplificar diseño)
  if (screen === 'phone_verification') {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-4">
        <div className="text-center max-w-md w-full">
          <EmotivaLogo />
          <h1 className="text-xl mb-8 text-[#1a1a1a]" style={{ fontFamily: "'Playfair Display', serif" }}>
            Verificación de teléfono
          </h1>

          <div className="space-y-6 text-left">
            <div>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="w-full px-0 py-3 border-0 border-b border-gray-300 focus:outline-none focus:border-[#1a1a1a] transition-colors bg-transparent text-center"
                placeholder="+54 9 11 1234-5678"
                disabled={!!sentSmsCode}
                style={{ fontFamily: "'Inter', sans-serif" }}
              />
            </div>

            {!sentSmsCode ? (
              <button
                onClick={handleSendSMSCode}
                disabled={!phoneNumber}
                className="w-full text-[#1a1a1a] text-sm underline decoration-1 underline-offset-4 hover:opacity-70 transition-opacity disabled:opacity-30 disabled:no-underline"
                style={{ fontFamily: "'Inter', sans-serif" }}
              >
                Enviar código por SMS →
              </button>
            ) : (
              <>
                <div>
                  <input
                    type="text"
                    value={smsCode}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '').slice(0, 4);
                      setSmsCode(value);
                    }}
                    className="w-full px-0 py-3 border-0 border-b border-gray-300 focus:outline-none focus:border-[#1a1a1a] transition-colors bg-transparent text-center text-2xl tracking-widest"
                    placeholder="0000"
                    maxLength={4}
                    style={{ fontFamily: "'Inter', sans-serif" }}
                  />
                </div>

                <button
                  onClick={handleVerifySMSCode}
                  disabled={smsCode.length !== 4}
                  className="w-full text-[#1a1a1a] text-sm underline decoration-1 underline-offset-4 hover:opacity-70 transition-opacity disabled:opacity-30 disabled:no-underline"
                  style={{ fontFamily: "'Inter', sans-serif" }}
                >
                  Verificar código →
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Número incorrecto
  if (screen === 'wrong_number') {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-4">
        <div className="text-center max-w-md w-full">
          <EmotivaLogo />
          <h1 className="text-xl mb-4 text-[#1a1a1a]" style={{ fontFamily: "'Playfair Display', serif" }}>
            Este mensaje no es para este número
          </h1>
          <p className="text-gray-500 text-sm mb-12" style={{ fontFamily: "'Inter', sans-serif" }}>
            El número ingresado no coincide con el destinatario del mensaje.
          </p>
          <button
            onClick={() => {
              setScreen('phone_verification');
              setPhoneNumber('');
              setSmsCode('');
              setSentSmsCode(null);
              setVerificationAttempts(0);
            }}
            className="text-[#1a1a1a] text-sm underline decoration-1 underline-offset-4 hover:opacity-70 transition-opacity"
            style={{ fontFamily: "'Inter', sans-serif" }}
          >
            Intentar nuevamente →
          </button>
        </div>
      </div>
    );
  }

  // PREPARACIÓN - Diseño minimalista elegante
  if (screen === 'preparation') {
    return (
      <div 
        className="min-h-screen bg-white flex flex-col items-center justify-center p-6"
        style={{
          opacity: fadeIn ? 1 : 0,
          transition: 'opacity 800ms ease-in-out'
        }}
      >
        <div className="max-w-lg w-full text-center">
          <div className="mb-16">
            <EmotivaLogo />
          </div>
          
          <h1 
            className="text-4xl md:text-5xl mb-8 text-[#1a1a1a] leading-tight"
            style={{ fontFamily: "'Playfair Display', serif", fontWeight: 400 }}
          >
            {label.recipient_name}, alguien tiene algo para decirte
          </h1>
          
          <div className="w-24 h-px bg-gray-300 mx-auto mb-8"></div>
          
          <p 
            className="text-gray-500 text-sm mb-16 leading-relaxed"
            style={{ fontFamily: "'Inter', sans-serif", fontWeight: 300 }}
          >
            Este mensaje fue escrito solo para vos.<br />
            Solo podrás leerlo una vez.
          </p>
          
          <button
            onClick={handlePreparationReady}
            className="text-[#1a1a1a] text-sm underline decoration-1 underline-offset-4 hover:opacity-70 transition-opacity"
            style={{ fontFamily: "'Inter', sans-serif" }}
          >
            Estoy listo/a →
          </button>
        </div>
      </div>
    );
  }

  // MENSAJE - Diseño minimalista elegante
  if (screen === 'message') {
    return (
      <div 
        className="min-h-screen bg-white flex flex-col items-center justify-center p-6 relative"
        style={{
          opacity: fadeIn ? 1 : 0,
          transition: 'opacity 800ms ease-in-out'
        }}
      >
        <div className="max-w-2xl w-full text-center relative">
          {/* Logo pequeño arriba */}
          <div className="mb-12">
            <EmotivaLogo />
          </div>
          
          {/* Comillas decorativas grandes */}
          <div 
            className="absolute top-20 left-1/2 transform -translate-x-1/2 -z-10"
            style={{
              fontSize: '120px',
              color: '#f0f0f0',
              fontFamily: "'Playfair Display', serif",
              lineHeight: 1,
              userSelect: 'none'
            }}
          >
            "
          </div>
          
          {/* Mensaje */}
          <div className="relative z-10 mb-12">
            <p 
              className="text-2xl md:text-3xl leading-relaxed text-[#1a1a1a] whitespace-pre-wrap"
              style={{ 
                fontFamily: "'Playfair Display', serif",
                fontWeight: 400,
                lineHeight: 1.8
              }}
            >
              {messageText}
            </p>
          </div>
          
          {/* Nombre del remitente */}
          <div 
            className="text-gray-500 text-sm mb-16 tracking-wider uppercase"
            style={{ fontFamily: "'Inter', sans-serif", fontWeight: 300 }}
          >
            — {label.sender_name}
          </div>
          
          {/* Opción de agradecer (aparece después de 5 segundos) */}
          {showThankYou && (
            <div 
              className="mt-8"
              style={{
                opacity: showThankYou ? 1 : 0,
                transition: 'opacity 500ms ease-in-out'
              }}
            >
              <button
                onClick={handleThankYou}
                className="text-gray-400 text-sm hover:text-[#1a1a1a] transition-colors underline decoration-1 underline-offset-4"
                style={{ fontFamily: "'Inter', sans-serif" }}
              >
                ¿Querés enviarle un gracias?
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Agradecimiento
  if (screen === 'thank_you') {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-4">
        <div className="text-center max-w-md w-full">
          <EmotivaLogo />
          <h1 className="text-2xl mb-4 text-[#1a1a1a]" style={{ fontFamily: "'Playfair Display', serif" }}>
            Gracias
          </h1>
          <p className="text-gray-500 text-sm" style={{ fontFamily: "'Inter', sans-serif" }}>
            Tu mensaje de agradecimiento ha sido enviado.
          </p>
        </div>
      </div>
    );
  }

  return null;
};
