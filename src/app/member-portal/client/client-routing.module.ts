import { Routes, RouterModule } from '@angular/router';
import { NgModule } from '@angular/core';
import { PermissionList } from '../../../shared/models/PermissionList.model';
import { NgxPermissionsGuard } from 'ngx-permissions';
import { ClientComponent } from './client.component';
import { ClientLandingComponent } from './landing/client-landing.component';
import { ClientManageComponent } from './manage/client-manage.component';
import { ClientDataResolver, DebtorDataResolver, AgreementInformationResolver } from '../../../shared/services/global/reference-data/reference-data-resolver.service';
import { ClientAdjustmentsLandingComponent } from './manage/client-adjustments/client-adjustments-landing/client-adjustments-landing.component';
import { ClientNotesComponent } from './manage/client-notes/client-notes.component';
import { ClientFilesLandingComponent } from './manage/client-files/landing/client-files-landing.component';
import { ClientStatementsLandingComponent } from './manage/client-statements/client-statements-landing/client-statements-landing.component';
import { ClientAgreementLandingComponent } from './manage/client-agreements/client-agreement-landing/client-agreement-landing.component';
import { CreateDigitalAgreementComponent } from './manage/client-agreements/create-digital-agreement/create-digital-agreement.component';
import { ClientDocumentsCreateComponent } from './manage/client-documents-create/client-documents-create.component';

const routes: Routes = [
    {
        path: '',
        component: ClientComponent,
        children: [
            {
                path: '', component: ClientLandingComponent,
                resolve: { referenceData: ClientDataResolver },
                canActivateChild: [NgxPermissionsGuard]
            },
            {
                path: 'digital-agreement',
                component: CreateDigitalAgreementComponent
            },
            {
                path: 'digital-agreement/:id',
                component: CreateDigitalAgreementComponent
            },
            {
                path: 'manage',
                children: [
                    {
                        path: '',
                        redirectTo: '/dashboard/client',
                        pathMatch: 'full'
                    },
                    {
                        path: ':id',
                        component: ClientManageComponent,
                        resolve: { referenceData: ClientDataResolver },
                    },
                    {
                        path: 'adjustments/:id',
                        component: ClientAdjustmentsLandingComponent
                    },
                    {
                        path: 'notes/:id',
                        component: ClientNotesComponent
                    },
                    {
                        path: 'files/:id',
                        component: ClientFilesLandingComponent
                    },
                    {
                        path: 'agreements/:id',
                        component: ClientAgreementLandingComponent
                    },
                    {
                        path: 'roster/:id',
                        component: ClientAdjustmentsLandingComponent
                    },
                    {
                        path: 'statements/:id',
                        component: ClientStatementsLandingComponent
                    },
                    {
                        path: 'audit/:id',
                        component: ClientAdjustmentsLandingComponent
                    },
                    {
                        path: 'client-document-create/:clientId/:formId/:documentId/:formHeaderAnswerId',
                        component: ClientDocumentsCreateComponent,
                        resolve: { referenceData: ClientDataResolver }
                    }                      
                ]
            }
        ]
    }
];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule]
})

export class ClientRoutingModule { }