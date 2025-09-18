import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { ImageCroppedEvent } from 'ngx-image-cropper';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';

@Component({
  selector: 'image-cropper-directive',
  templateUrl: './image-cropper.component.html',
  styleUrls: ['./image-cropper.component.scss']
})
export class ImageCropperComponent implements OnInit {

  @Input() imageChangedEvent: any = '';
  @Input() aspectRatio: number = 50 / 20;
  @Output() croppingDone = new EventEmitter<File>();

  croppedImage: any = '';
  filename: string = '';
  mimeType: string = '';
  showCropper = false;

  constructor(private blockUIService: UILoaderService, private notificationService: NotificationHandlerService) { }

  ngOnInit(): void {
  }

  imageCropped(event: ImageCroppedEvent) {
    this.croppedImage = event.base64;
  }

  cropImage() {
    this.filename = this.imageChangedEvent.target.files[0].name;
    this.mimeType = this.imageChangedEvent.target.files[0].type;
    const file = this.base64ToFile(this.croppedImage, this.filename, this.mimeType);
    this.croppingDone.emit(file);
    this.imageChangedEvent = null;
    this.showCropper = false;
  }

  base64ToFile(base64: string, filename: string, mimeType: string): File {
    // Split the base64 string to get the data part
    const base64Parts = base64.split(',');
    const contentType = base64Parts[0].match(/:(.*?);/)[1];

    // Decode the base64 data
    const byteCharacters = atob(base64Parts[1]);
    const byteArrays = [];

    for (let offset = 0; offset < byteCharacters.length; offset += 512) {
      const slice = byteCharacters.slice(offset, offset + 512);

      const byteNumbers = new Array(slice.length);
      for (let i = 0; i < slice.length; i++) {
        byteNumbers[i] = slice.charCodeAt(i);
      }

      const byteArray = new Uint8Array(byteNumbers);
      byteArrays.push(byteArray);
    }

    const blob = new Blob(byteArrays, { type: contentType });
    return new File([blob], filename, { type: mimeType });
  }

  close() {
    this.imageChangedEvent = null;
    this.showCropper = false;
  }

  imageLoaded() {
    this.showCropper = true;
    this.blockUIService.stopBlockUILoader();
  }

  loadImageFailed() {
    this.notificationService.error("Cropper Cant process the image/event!");
  }
}
