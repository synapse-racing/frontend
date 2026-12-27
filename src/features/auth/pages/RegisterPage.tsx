import { ApiError } from '../../../shared/api/http.ts'
import { ErrorNotice } from '../../../shared/components/ErrorNotice.tsx'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { errorMessage } from '../../../shared/errors/user-errors.ts'
import { requestGuestImport } from '../../training/persistence/import-guest-training.ts'
import { AuthLayout } from '../components/AuthLayout.tsx'
import { ServerWakeNotice } from '../components/ServerWakeNotice.tsx'
import { useAuth } from '../context/useAuth.ts'
import {
  registerSchema,
  type RegisterFormData,
} from '../schemas/auth.schemas.ts'

export function RegisterPage() {
  const auth = useAuth()
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    setError,
  } = useForm<RegisterFormData>({ resolver: zodResolver(registerSchema) })

  const submit = handleSubmit(async (data) => {
    try {
      if (auth.status === 'visitor') requestGuestImport()
      await auth.register(data)
    } catch (error) {
      const isColdStartError =
        error instanceof ApiError && [502, 503, 504].includes(error.status)
      setError('root', {
        message: isColdStartError
          ? 'Espera unos segundos mientras el servidor termina de encender y vuelve a intentarlo.'
          : errorMessage(error, 'No se pudo crear la cuenta'),
      })
    }
  })

  return (
    <AuthLayout>
      <form className="auth-form auth-form--register" onSubmit={submit} noValidate>
        <h2>Crear cuenta</h2>
        <p className="auth-form__lead">{auth.status === 'visitor' ? 'Crea tu cuenta para guardar los entrenamientos de este dispositivo.' : 'Prepara tu primer laboratorio NEAT.'}</p>

        <label className="field">
          Nombre de usuario
          <input autoComplete="username" {...register('username')} />
          {errors.username && (
            <span className="field__error">{errors.username.message}</span>
          )}
        </label>

        <label className="field">
          Correo
          <input type="email" autoComplete="email" {...register('email')} />
          {errors.email && (
            <span className="field__error">{errors.email.message}</span>
          )}
        </label>

        <label className="field">
          Contraseña
          <input
            type="password"
            autoComplete="new-password"
            {...register('password')}
          />
          {errors.password && (
            <span className="field__error">{errors.password.message}</span>
          )}
        </label>

        <ServerWakeNotice isSubmitting={isSubmitting} />
        <ErrorNotice error={errors.root?.message} />

        <button className="primary-button" disabled={isSubmitting}>
          {isSubmitting ? 'Creando cuenta...' : 'Crear cuenta'}
        </button>
        <p className="auth-form__switch">
          ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
        </p>
      </form>
    </AuthLayout>
  )
}
