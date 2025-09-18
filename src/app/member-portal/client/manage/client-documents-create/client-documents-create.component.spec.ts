import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClientDocumentsCreateComponent } from './client-documents-create.component';

describe('ClientDocumentsCreateComponent', () => {
  let component: ClientDocumentsCreateComponent;
  let fixture: ComponentFixture<ClientDocumentsCreateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClientDocumentsCreateComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ClientDocumentsCreateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
