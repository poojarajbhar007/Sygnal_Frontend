import { DatePipe } from '@angular/common';
import { HTTP_INTERCEPTORS, HttpClient, provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { ErrorHandler, NgModule } from '@angular/core';
import { FlexLayoutModule } from '@angular/flex-layout';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { NgIdleKeepaliveModule } from '@ng-idle/keepalive';
import { TranslateLoader, TranslateModule } from '@ngx-translate/core';
import { TranslateHttpLoader } from '@ngx-translate/http-loader';
import { BlockUIModule } from 'ng-block-ui';
import { RECAPTCHA_V3_SITE_KEY, RecaptchaV3Module } from 'ng-recaptcha';
import { PERFECT_SCROLLBAR_CONFIG, PerfectScrollbarConfigInterface } from 'ngx-perfect-scrollbar';
import { NgxPermissionsModule } from 'ngx-permissions';
import { ToastrModule } from 'ngx-toastr';
import { NgxUiLoaderModule } from 'ngx-ui-loader';
import { AdminAuthGuard } from 'src/shared/services/gaurds/admin-auth-guard';
import { CalendarService } from 'src/shared/services/global/calendar.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { StorageCompanyDetailsHandlerService } from 'src/shared/services/global/storagecompanydetailshandlerservice';
import { RequestInterceptor } from 'src/shared/services/interceptors/request-interceptor';
import { Configuration } from 'src/shared/utilities/configuration';
import { CustomComponentsModule } from '../shared/components/custom-components.module';
import { ngxUiLoaderConfig } from '../shared/components/ngx-ui-loader/ngxUiLoaderConfig';
import { GlobalErrorHandler } from '../shared/handler/GlobalErrorHandler';
import { KendoModule } from '../shared/modules/kendo-module';
import { MaterialModule } from '../shared/modules/meterial-module';
import { SharedPipeModule } from '../shared/pipe/shared-pipes.module';
import { BlockCopyPasteDirective } from '../shared/services/directives/BlockCopyPasteDirective';
import { AuthGuard } from '../shared/services/gaurds/auth-guard';
import { AuthTokenHandlerService } from '../shared/services/global/authenciation-token-handler';
import { DataService } from '../shared/services/global/data.service';
import { FormHandlerService } from '../shared/services/global/form-handler.service';
import { GlobalSharedService } from '../shared/services/global/global-shared.service';
import { UserLogInService } from '../shared/services/global/login-handler.services';
import { LogoutHandlerService } from '../shared/services/global/logout-handler.service';
import { NotificationHandlerService } from '../shared/services/global/notification.service';
import { StorageHandlerService } from '../shared/services/global/storagehandler.service';
import { StorageUserDetailsHandlerService } from '../shared/services/global/storageuserdetailshandler';
import { UILoaderService } from '../shared/services/global/ui-loader.service';
import { ResponseInterceptor } from '../shared/services/interceptors/response-interceptor';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { SharedCustomComponentsModule } from './member-portal/components/shared-custom-components.module';

export function httpTranslateLoader(http: HttpClient) {
    return new TranslateHttpLoader(http);
}

const DEFAULT_PERFECT_SCROLLBAR_CONFIG: PerfectScrollbarConfigInterface = {
    suppressScrollX: true
};

@NgModule({
    declarations: [
        AppComponent,
        BlockCopyPasteDirective
    ],
    bootstrap: [AppComponent],
    imports: [
        BrowserModule,
        AppRoutingModule,
        BrowserAnimationsModule,
        MaterialModule,
        KendoModule,
        BlockUIModule.forRoot(),
        ToastrModule.forRoot(),
        FormsModule,
        ReactiveFormsModule,
        FlexLayoutModule,
        NgxPermissionsModule.forRoot(),
        TranslateModule.forRoot({
            loader: {
                provide: TranslateLoader,
                useFactory: httpTranslateLoader,
                deps: [HttpClient]
            }
        }),
        NgxUiLoaderModule.forRoot(ngxUiLoaderConfig),
        NgIdleKeepaliveModule.forRoot(),
        CustomComponentsModule,
        SharedPipeModule,
        SharedCustomComponentsModule,
        RecaptchaV3Module], providers: [Configuration, NotificationHandlerService, DataService, GlobalSharedService, FormHandlerService, StorageHandlerService, AuthTokenHandlerService, StorageUserDetailsHandlerService, UILoaderService, AuthGuard, AdminAuthGuard, PaginationConfigService, LogoutHandlerService, CalendarService, UserLogInService, StorageCompanyDetailsHandlerService,
            {
                provide: HTTP_INTERCEPTORS,
                useClass: RequestInterceptor,
                multi: true
            },
            {
                provide: HTTP_INTERCEPTORS,
                useClass: ResponseInterceptor,
                multi: true
            },
            DatePipe,
            {
                provide: ErrorHandler, useClass: GlobalErrorHandler
            },
            {
                provide: PERFECT_SCROLLBAR_CONFIG,
                useValue: DEFAULT_PERFECT_SCROLLBAR_CONFIG
            },
            {
                provide: RECAPTCHA_V3_SITE_KEY, useValue: "6LclSpAcAAAAAGqJLlQpH7DlOFQ0HCCiVpht1uRh"
            }, provideHttpClient(withInterceptorsFromDi())]
})
export class AppModule { }
