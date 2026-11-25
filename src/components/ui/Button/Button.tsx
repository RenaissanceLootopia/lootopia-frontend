import LoaderCircle from 'lucide-react/icons/loader-circle'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cx } from '../cx'
import type { Icon } from '../types'
import './Button.css'

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'quiet'

interface ButtonLookProps {
  /** Principal (un seul par écran), secondaire, suppression ou discret (charte §9). */
  variant?: ButtonVariant
  fullWidth?: boolean
  /** Marges réduites ; la hauteur de 44 px est conservée. */
  compact?: boolean
  /** Icône de 20 px placée avant le libellé. */
  icon?: Icon
  children: ReactNode
}

function buttonClass({ variant = 'primary', fullWidth, compact }: ButtonLookProps, extra?: string) {
  return cx(
    'button',
    `button--${variant}`,
    fullWidth && 'button--full',
    compact && 'button--compact',
    extra,
  )
}

function ButtonContent({
  icon: IconComponent,
  inactive = false,
  spinning = false,
  children,
}: {
  icon?: Icon
  inactive?: boolean
  spinning?: boolean
  children: ReactNode
}) {
  return (
    <span
      className={cx('button__content', inactive && 'button__content--inactive')}
      aria-hidden={inactive || undefined}
    >
      {IconComponent && (
        <IconComponent
          className={cx('button__icon', spinning && 'button__spinner')}
          size={20}
          aria-hidden="true"
        />
      )}
      <span>{children}</span>
    </span>
  )
}

export interface ButtonProps
  extends ButtonLookProps, Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  /**
   * En cours d'envoi : bouton désactivé, libellé « Envoi… », même taille, annoncé aux lecteurs
   * d'écran. Passer false dès le départ si le bouton peut passer en envoi, pour que la zone
   * d'annonce existe avant le changement.
   */
  busy?: boolean
  busyLabel?: string
}

export function Button({
  variant,
  fullWidth,
  compact,
  icon: IconComponent,
  busy,
  busyLabel = 'Envoi…',
  disabled,
  type = 'button',
  className,
  children,
  ...rest
}: ButtonProps) {
  const look = { variant, fullWidth, compact, children }
  return (
    <>
      <button
        {...rest}
        type={type}
        className={buttonClass(look, cx(busy && 'button--busy', className))}
        disabled={disabled || busy}
        aria-busy={busy || undefined}
      >
        {busy === undefined ? (
          <ButtonContent icon={IconComponent}>{children}</ButtonContent>
        ) : (
          // Les deux contenus occupent la même case : la taille ne change pas pendant l'envoi.
          <span className="button__layers">
            <ButtonContent icon={IconComponent} inactive={busy}>
              {children}
            </ButtonContent>
            <ButtonContent icon={LoaderCircle} spinning inactive={!busy}>
              {busyLabel}
            </ButtonContent>
          </span>
        )}
      </button>
      {busy !== undefined && (
        <span className="visually-hidden" role="status">
          {busy ? busyLabel : ''}
        </span>
      )}
    </>
  )
}

export interface ButtonLinkProps extends ButtonLookProps, Omit<LinkProps, 'children'> {}

/** Lien présenté comme un bouton (navigation vers un autre écran). */
export function ButtonLink({
  variant,
  fullWidth,
  compact,
  icon: IconComponent,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link {...rest} className={buttonClass({ variant, fullWidth, compact, children }, className)}>
      <ButtonContent icon={IconComponent}>{children}</ButtonContent>
    </Link>
  )
}

export interface IconButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children' | 'aria-label'
> {
  icon: Icon
  /** Nom accessible obligatoire, en français (« Afficher le mot de passe »). */
  label: string
  /** Contour et fond de surface (par défaut) ou bouton nu sans fond ni contour (icône 24 px). */
  variant?: 'outlined' | 'bare'
  /** Pour une bascule : état enfoncé annoncé par aria-pressed. */
  pressed?: boolean
}

export function IconButton({
  icon: IconComponent,
  label,
  variant = 'outlined',
  pressed,
  type = 'button',
  className,
  ...rest
}: IconButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      className={cx('icon-button', `icon-button--${variant}`, className)}
      aria-label={label}
      aria-pressed={pressed}
    >
      <IconComponent size={variant === 'bare' ? 24 : 20} aria-hidden="true" />
    </button>
  )
}

export interface ButtonGroupProps {
  children: ReactNode
  /** Empilés en pleine largeur sur mobile. */
  stack?: boolean
  /** Alignés à droite (fenêtre modale). */
  align?: 'start' | 'end'
  className?: string
}

export function ButtonGroup({ children, stack, align = 'start', className }: ButtonGroupProps) {
  return (
    <div
      className={cx(
        'button-group',
        stack && 'button-group--stack',
        align === 'end' && 'button-group--end',
        className,
      )}
    >
      {children}
    </div>
  )
}
