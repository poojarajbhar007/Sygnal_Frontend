import { Injectable } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import { Configuration } from '../../utilities/configuration';
import * as _ from 'underscore';
import { url } from 'inspector';
import { Router } from '@angular/router';

@Injectable()
export class NotificationHandlerService {

    private languageFileObject: any;

    constructor(private toastrService: ToastrService, private router: Router, private configuration: Configuration) {
        this.languageFileObject = this.configuration.languageFileObject;
    }

    /**
     * Display success message
     */
    sucess(displayContent?: { customDisplayMsg: string, title: string, url?: string, urlParam?}) {
        const messageTitle = !_.isEmpty(displayContent?.title) ? displayContent.title : this.languageFileObject.default.Shared.ToastrMessages.Title.Success;
        const messageContent = !_.isEmpty(displayContent?.customDisplayMsg) ? displayContent.customDisplayMsg : this.languageFileObject.default.Shared.ToastrMessages.Message.SuccessMessage;
        const toast = this.toastrService.success(messageContent, messageTitle);

        toast.onTap.subscribe((action) => {
            if (!!displayContent?.url && displayContent?.url.length > 2) {
                const param = displayContent?.urlParam || {};
                this.router.navigate([displayContent.url, param]);
            }
        });
    }

    /**
    * Display error message
    */
    //error(displayContent: { customDisplayMsg: string, title: string }) {

    //    var messageTitle = !_.isEmpty(displayContent?.customDisplayMsg) ? displayContent.customDisplayMsg : this.languageFileObject.default.Shared.ToastrMessages.Title.Error;
    //    var messageContent = !_.isEmpty(displayContent?.customDisplayMsg) ? displayContent.customDisplayMsg : this.languageFileObject.default.Shared.ToastrMessages.Message.ServiceError;

    //    this.toastrService.error(messageContent, messageTitle);
    //} 

    error(customDisplayMsg) {

        var messageTitle = this.languageFileObject.default.Shared.ToastrMessages.Title.Error;
        var messageContent = !_.isEmpty(customDisplayMsg) ? customDisplayMsg : this.languageFileObject.default.Shared.ToastrMessages.Message.ServiceError;

        this.toastrService.error(messageContent, messageTitle);
    }

    /**
     * Display multiple error message
     */
    errorMultiple(errorList) {

        let errorListMap = errorList.map(x => x.description);
        var customDisplayMsg = errorListMap.join("<br />");

        var messageTitle = this.languageFileObject.default.Shared.ToastrMessages.Title.Error;
        var messageContent = !_.isEmpty(customDisplayMsg) ? customDisplayMsg : this.languageFileObject.default.Shared.ToastrMessages.Message.ServiceError;

        this.toastrService.error(messageContent, messageTitle, { enableHtml: true });
    }

    /**
     * Display warning message
     */
    warning(displayContent: { customDisplayMsg: string, title: string }) {

        var messageTitle = !_.isEmpty(displayContent?.title) ? displayContent.title : this.languageFileObject.default.Shared.ToastrMessages.Title.Warning;
        var messageContent = !_.isEmpty(displayContent?.customDisplayMsg) ? displayContent.customDisplayMsg : this.languageFileObject.default.Shared.ToastrMessages.Message.ServiceError;

        this.toastrService.warning(messageContent, messageTitle);
    }

    /**
     * Display info message
     */
    info(displayContent: { customDisplayMsg: string, title: string }) {

        var messageTitle = !_.isEmpty(displayContent?.customDisplayMsg) ? displayContent.customDisplayMsg : this.languageFileObject.default.Shared.ToastrMessages.Title.Info;
        var messageContent = !_.isEmpty(displayContent?.customDisplayMsg) ? displayContent.customDisplayMsg : this.languageFileObject.default.Shared.ToastrMessages.Message.ServiceError;

        this.toastrService.info(messageContent, messageTitle);
    }
}