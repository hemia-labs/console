import { ConfigService } from '@nestjs/config';
import { BadRequestException, Injectable } from '@nestjs/common';
import { HemiaIdAdminClient } from '../../../integrations/hemia-id/hemia-id-admin.client';
import {
  HemiaIdAdminAuth,
  HemiaIdAdminMethod,
} from '../../../integrations/hemia-id/hemia-id-admin.types';
import { CreateOAuthClientDto } from './dtos/create-oauth-client.dto';
import { OAuthClientListValueDto } from './dtos/oauth-client-list-value.dto';
import { UpdateOAuthClientDto } from './dtos/update-oauth-client.dto';

export type OAuthClientListPath =
  'redirect-uris' | 'scopes' | 'grant-types' | 'response-types';

@Injectable()
export class OAuthClientsService {
  constructor(
    private readonly hemiaIdAdminClient: HemiaIdAdminClient,
    private readonly config: ConfigService,
  ) {}

  connectionSettings() {
    return {
      issuer: this.config.getOrThrow<string>('sso.issuer'),
      authorizationUrl: this.config.getOrThrow<string>('sso.authorizationUrl'),
      tokenUrl: this.config.getOrThrow<string>('sso.tokenUrl'),
      jwksUrl: this.config.getOrThrow<string>('sso.jwksUrl'),
    };
  }

  findAll(auth: HemiaIdAdminAuth): Promise<unknown> {
    return this.hemiaIdAdminClient.requestService({
      method: 'GET',
      path: '/oauth-clients',
      auth,
    });
  }

  findOne(id: string, auth: HemiaIdAdminAuth): Promise<unknown> {
    return this.hemiaIdAdminClient.requestService({
      method: 'GET',
      path: `/oauth-clients/${id}`,
      auth,
    });
  }

  create(dto: CreateOAuthClientDto, auth: HemiaIdAdminAuth): Promise<unknown> {
    return this.hemiaIdAdminClient.requestService({
      method: 'POST',
      path: '/oauth-clients',
      body: dto,
      auth,
    });
  }

  update(
    id: string,
    dto: UpdateOAuthClientDto,
    auth: HemiaIdAdminAuth,
  ): Promise<unknown> {
    if (dto.type !== undefined)
      throw new BadRequestException(
        'El tipo no se cambia al editar. Crea otro cliente para usar un tipo diferente.',
      );
    return this.hemiaIdAdminClient.requestService({
      method: 'PATCH',
      path: `/oauth-clients/${id}`,
      body: dto,
      auth,
    });
  }

  async rotateSecret(id: string, auth: HemiaIdAdminAuth): Promise<unknown> {
    const client = (await this.findOne(id, auth)) as {
      type: string;
      status: string;
    };
    if (client.type !== 'confidential' || client.status === 'deleted')
      throw new BadRequestException(
        'Solo los clientes confidenciales vigentes utilizan un secreto.',
      );
    return this.hemiaIdAdminClient.requestService({
      method: 'POST',
      path: `/oauth-clients/${id}/rotate-secret`,
      auth,
    });
  }

  addListValue(
    id: string,
    listPath: OAuthClientListPath,
    dto: OAuthClientListValueDto,
    auth: HemiaIdAdminAuth,
  ): Promise<unknown> {
    return this.sendListValue('POST', id, listPath, dto, auth);
  }

  removeListValue(
    id: string,
    listPath: OAuthClientListPath,
    dto: OAuthClientListValueDto,
    auth: HemiaIdAdminAuth,
  ): Promise<unknown> {
    return this.sendListValue('DELETE', id, listPath, dto, auth);
  }

  remove(id: string, auth: HemiaIdAdminAuth): Promise<unknown> {
    return this.hemiaIdAdminClient.requestService({
      method: 'DELETE',
      path: `/oauth-clients/${id}`,
      auth,
    });
  }

  private sendListValue(
    method: HemiaIdAdminMethod,
    id: string,
    listPath: OAuthClientListPath,
    dto: OAuthClientListValueDto,
    auth: HemiaIdAdminAuth,
  ): Promise<unknown> {
    return this.hemiaIdAdminClient.requestService({
      method,
      path: `/oauth-clients/${id}/${listPath}`,
      body: dto,
      auth,
    });
  }
}
