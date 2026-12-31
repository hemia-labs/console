import { IsUUID } from 'class-validator';

export class UserSessionParamDto {
  @IsUUID('4', { message: 'El id del usuario debe ser un UUID valido' })
  id: string;

  @IsUUID('4', { message: 'El id de la sesion debe ser un UUID valido' })
  sessionId: string;
}
