import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ClientNdisFormComponent } from './client-ndis-form.component';

describe('ClientNdisFormComponent', () => {
  let component: ClientNdisFormComponent;
  let fixture: ComponentFixture<ClientNdisFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ClientNdisFormComponent ]
    })
    .compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(ClientNdisFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
